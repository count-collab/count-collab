import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "$lib/db";
import {
  counters,
  dashboardItems,
  dashboards,
  teamMembers,
  teams,
} from "$lib/db/schema";
import { isTeamRoleAtLeast } from "$lib/roles";
import { generateShareToken } from "$lib/server/crypto";
import { logEventInTx } from "$lib/server/events";
import {
  removeCounterFollowers,
  removeDashboardFollowers,
} from "$lib/server/followers";
import { logger } from "$lib/server/logger";
import { getActingTeamRole } from "$lib/server/team-authorize";

export type TransferFailure = {
  ok: false;
  status: 400 | 403 | 404;
  message: string;
};

export type TransferResult = { ok: true } | TransferFailure;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

type Ownership = {
  ownerId: string | null;
  teamId: string | null;
  visibilityMode: string;
};

function fail(status: TransferFailure["status"], message: string) {
  return { ok: false, status, message } as const;
}

/**
 * Apply the transfer permission matrix for one resource.
 * Personal source: actor must be the owner. Team source: team owner (admins may only
 * move resources into a team). Team target: editor+.
 */
async function checkTransfer(
  actorUserId: string,
  resource: Ownership,
  targetTeamId: string | null,
  getRole: typeof getActingTeamRole,
): Promise<TransferResult> {
  if (resource.teamId === targetTeamId) {
    return fail(
      400,
      targetTeamId ? "Already in this team" : "Already a personal resource",
    );
  }

  if (resource.teamId === null) {
    if (resource.ownerId !== actorUserId) {
      return fail(403, "Only the owner can transfer a personal resource");
    }
  } else {
    const sourceRole = await getRole(actorUserId, resource.teamId);
    // getActingTeamRole maps the team:edit_any permission to "owner"
    if (sourceRole !== "owner") {
      return fail(403, "Only a team owner can move a resource out of its team");
    }
  }

  if (targetTeamId !== null) {
    const targetRole = await getRole(actorUserId, targetTeamId);
    // Non-members get the same 404 as for a missing team
    if (!targetRole) return fail(404, "Team not found");
    if (!isTeamRoleAtLeast(targetRole, "editor")) {
      return fail(403, "Editor role required in the target team");
    }
  }

  return { ok: true };
}

function memoizedRoleLookup(): typeof getActingTeamRole {
  const cache = new Map<string, ReturnType<typeof getActingTeamRole>>();
  return (userId, teamId) => {
    const key = `${userId}:${teamId}`;
    let role = cache.get(key);
    if (!role) {
      role = getActingTeamRole(userId, teamId);
      cache.set(key, role);
    }
    return role;
  };
}

async function teamExists(tx: Tx, teamId: string): Promise<boolean> {
  const [row] = await tx
    .select({ id: teams.id })
    .from(teams)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(teams.id, teamId as any))
    // Serializes with deleteTeam's FOR UPDATE so a team can't vanish mid-transfer
    .for("share");
  return !!row;
}

/**
 * Share-lock the actor's memberships so a concurrent demotion or removal can't commit mid-transfer.
 */
async function lockActorMemberships(
  tx: Tx,
  actorUserId: string,
  teamIds: (string | null)[],
): Promise<void> {
  const ids = [...new Set(teamIds.filter((id): id is string => id !== null))];
  if (ids.length === 0) return;

  await tx
    .select({ id: teamMembers.id })
    .from(teamMembers)
    .where(
      and(
        eq(teamMembers.userId, actorUserId),
        // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
        inArray(teamMembers.teamId, ids as any),
      ),
    )
    .for("share");
}

function ownershipUpdate(
  actorUserId: string,
  targetTeamId: string | null,
  source: Ownership,
) {
  return {
    teamId: targetTeamId,
    updatedAt: new Date(),
    ...(targetTeamId === null ? { ownerId: actorUserId } : {}),
    // Leaving a team: old links and followers must not carry over to the new owner
    ...(source.teamId !== null
      ? {
          shareToken:
            source.visibilityMode === "private" ? generateShareToken() : null,
        }
      : {}),
  };
}

/** Apply an already checked move of one resource: new owner, followers and event. */
async function applyCounterMove(
  tx: Tx,
  actorUserId: string,
  counter: Ownership & { id: string },
  targetTeamId: string | null,
): Promise<void> {
  await tx
    .update(counters)
    .set(ownershipUpdate(actorUserId, targetTeamId, counter))
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(counters.id, counter.id as any));

  if (counter.teamId !== null) {
    await removeCounterFollowers(counter.id, tx);
  }

  await logTransfer(tx, actorUserId, "counter", counter, targetTeamId);
}

async function applyDashboardMove(
  tx: Tx,
  actorUserId: string,
  dashboard: Ownership & { id: string },
  targetTeamId: string | null,
): Promise<void> {
  await tx
    .update(dashboards)
    .set(ownershipUpdate(actorUserId, targetTeamId, dashboard))
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(dashboards.id, dashboard.id as any));

  if (dashboard.teamId !== null) {
    await removeDashboardFollowers(dashboard.id, tx);
  }

  await logTransfer(tx, actorUserId, "dashboard", dashboard, targetTeamId);
}

function logTransfer(
  tx: Tx,
  actorUserId: string,
  resourceType: "counter" | "dashboard",
  resource: Ownership & { id: string },
  targetTeamId: string | null,
) {
  return logEventInTx(tx, {
    eventType: "resource_transferred",
    userId: actorUserId,
    entityId: resource.id,
    entityType: resourceType,
    metadata: {
      resourceType,
      actorId: actorUserId,
      fromTeamId: resource.teamId,
      toTeamId: targetTeamId,
    },
  });
}

export async function transferCounter(
  actorUserId: string,
  counterId: string,
  targetTeamId: string | null,
): Promise<TransferResult> {
  const result = await db.transaction(async (tx): Promise<TransferResult> => {
    const [counter] = await tx
      .select({
        ownerId: counters.ownerId,
        teamId: counters.teamId,
        visibilityMode: counters.visibilityMode,
      })
      .from(counters)
      // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
      .where(eq(counters.id, counterId as any))
      .for("update");

    if (!counter) return fail(404, "Counter not found");

    if (targetTeamId && !(await teamExists(tx, targetTeamId))) {
      return fail(404, "Team not found");
    }

    await lockActorMemberships(tx, actorUserId, [counter.teamId, targetTeamId]);

    const check = await checkTransfer(
      actorUserId,
      counter,
      targetTeamId,
      getActingTeamRole,
    );
    if (!check.ok) return check;

    await applyCounterMove(
      tx,
      actorUserId,
      { ...counter, id: counterId },
      targetTeamId,
    );

    return { ok: true };
  });

  if (result.ok) {
    logger.info("Counter transferred", { counterId, targetTeamId });
  }

  return result;
}

/**
 * Transfer a dashboard and, atomically, any of its counters listed in alsoMoveCounterIds.
 */
export async function transferDashboard(
  actorUserId: string,
  dashboardId: string,
  targetTeamId: string | null,
  alsoMoveCounterIds: string[],
): Promise<TransferResult> {
  const counterIds = [...new Set(alsoMoveCounterIds)];
  const getRole = memoizedRoleLookup();

  const result = await db.transaction(async (tx): Promise<TransferResult> => {
    const [dashboard] = await tx
      .select({
        ownerId: dashboards.ownerId,
        teamId: dashboards.teamId,
        visibilityMode: dashboards.visibilityMode,
      })
      .from(dashboards)
      // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
      .where(eq(dashboards.id, dashboardId as any))
      .for("update");

    if (!dashboard) return fail(404, "Dashboard not found");

    if (targetTeamId && !(await teamExists(tx, targetTeamId))) {
      return fail(404, "Team not found");
    }

    await lockActorMemberships(tx, actorUserId, [
      dashboard.teamId,
      targetTeamId,
    ]);

    const check = await checkTransfer(
      actorUserId,
      dashboard,
      targetTeamId,
      getRole,
    );
    if (!check.ok) return check;

    const movedCounters: (Ownership & { id: string })[] = [];

    if (counterIds.length > 0) {
      const counterRows = await tx
        .select({
          id: counters.id,
          ownerId: counters.ownerId,
          teamId: counters.teamId,
          visibilityMode: counters.visibilityMode,
        })
        .from(counters)
        // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
        .where(inArray(counters.id, counterIds as any))
        .for("update");

      const itemRows = await tx
        .select({ counterId: dashboardItems.counterId })
        .from(dashboardItems)
        .where(
          and(
            // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
            eq(dashboardItems.dashboardId, dashboardId as any),
            // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
            inArray(dashboardItems.counterId, counterIds as any),
          ),
        );

      const onDashboard = new Set(itemRows.map((r) => r.counterId));
      const byId = new Map(counterRows.map((c) => [c.id, c]));

      await lockActorMemberships(
        tx,
        actorUserId,
        counterRows.map((c) => c.teamId),
      );

      for (const id of counterIds) {
        const counter = byId.get(id);
        if (!counter || !onDashboard.has(id)) {
          // Don't echo the title: the actor may have no access to arbitrary counters
          return fail(400, `Counter ${id} is not on this dashboard`);
        }

        const counterCheck = await checkTransfer(
          actorUserId,
          counter,
          targetTeamId,
          getRole,
        );
        if (!counterCheck.ok) {
          return fail(
            counterCheck.status,
            `Cannot move counter ${id}: ${counterCheck.message}`,
          );
        }

        movedCounters.push({ ...counter, id });
      }
    }

    await applyDashboardMove(
      tx,
      actorUserId,
      { ...dashboard, id: dashboardId },
      targetTeamId,
    );
    for (const counter of movedCounters) {
      await applyCounterMove(tx, actorUserId, counter, targetTeamId);
    }

    return { ok: true };
  });

  if (result.ok) {
    logger.info("Dashboard transferred", {
      dashboardId,
      targetTeamId,
      counters: counterIds.length,
    });
  }

  return result;
}

/**
 * Move several personally owned resources into a team. Everything is checked before the
 * first change, so one item that can't be moved leaves all of them where they are.
 */
export async function moveResourcesIntoTeam(
  actorUserId: string,
  teamId: string,
  resources: { counterIds: string[]; dashboardIds: string[] },
): Promise<TransferResult> {
  const counterIds = [...new Set(resources.counterIds)];
  const dashboardIds = [...new Set(resources.dashboardIds)];
  const getRole = memoizedRoleLookup();

  const result = await db.transaction(async (tx): Promise<TransferResult> => {
    if (!(await teamExists(tx, teamId))) return fail(404, "Team not found");
    await lockActorMemberships(tx, actorUserId, [teamId]);

    // Dashboards before counters, each in ID order: the same order as transferDashboard
    const dashboardRows =
      dashboardIds.length === 0
        ? []
        : await tx
            .select({
              id: dashboards.id,
              title: dashboards.title,
              ownerId: dashboards.ownerId,
              teamId: dashboards.teamId,
              visibilityMode: dashboards.visibilityMode,
            })
            .from(dashboards)
            // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
            .where(inArray(dashboards.id, dashboardIds as any))
            .orderBy(asc(dashboards.id))
            .for("update");
    const counterRows =
      counterIds.length === 0
        ? []
        : await tx
            .select({
              id: counters.id,
              title: counters.title,
              ownerId: counters.ownerId,
              teamId: counters.teamId,
              visibilityMode: counters.visibilityMode,
            })
            .from(counters)
            // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
            .where(inArray(counters.id, counterIds as any))
            .orderBy(asc(counters.id))
            .for("update");

    if (
      dashboardRows.length < dashboardIds.length ||
      counterRows.length < counterIds.length
    ) {
      return fail(404, "Some of the selected items no longer exist");
    }

    for (const resource of [...dashboardRows, ...counterRows]) {
      if (resource.teamId !== null || resource.ownerId !== actorUserId) {
        return fail(
          403,
          // Only name items the actor created: others may be private
          resource.ownerId === actorUserId
            ? `"${resource.title}" already belongs to a team`
            : "Only the owner can move a personal resource",
        );
      }
      const check = await checkTransfer(
        actorUserId,
        resource,
        teamId,
        getRole,
      );
      if (!check.ok) return check;
    }

    for (const dashboard of dashboardRows) {
      await applyDashboardMove(tx, actorUserId, dashboard, teamId);
    }
    for (const counter of counterRows) {
      await applyCounterMove(tx, actorUserId, counter, teamId);
    }

    return { ok: true };
  });

  if (result.ok) {
    logger.info("Resources moved into team", {
      teamId,
      counters: counterIds.length,
      dashboards: dashboardIds.length,
    });
  }

  return result;
}
