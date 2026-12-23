import { error, json } from "@sveltejs/kit";
import { listMovableResources } from "$lib/server/collection";
import { logger } from "$lib/server/logger";
import { parseAndValidateBody } from "$lib/server/request";
import { canEditTeamResources, canViewTeam } from "$lib/server/team-authorize";
import { moveResourcesIntoTeam } from "$lib/server/transfer";
import { emitDashboardUpdated, emitRoomRevoked } from "$lib/utils/socket";
import {
  MOVE_LIMIT,
  moveIntoTeamSchema,
  teamIdSchema,
} from "$lib/utils/validation";
import type { RequestHandler } from "./$types";

/** The caller's own resources that can be moved into this team. */
export const GET: RequestHandler = async ({ params, url, locals }) => {
  if (!teamIdSchema.safeParse(params.id).success) {
    throw error(400, "Invalid team ID format");
  }

  const session = await locals.auth();
  if (!session?.user?.id) {
    throw error(401, "Sign in to move resources");
  }

  if (!(await canEditTeamResources(session.user.id, params.id))) {
    if (!(await canViewTeam(session.user.id, params.id))) {
      throw error(404, "Team not found");
    }
    throw error(403, "Editor role required in this team");
  }

  const type =
    url.searchParams.get("type") === "dashboards" ? "dashboards" : "counters";
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 80);

  return json(
    await listMovableResources(session.user.id, type, query, MOVE_LIMIT),
  );
};

export const POST: RequestHandler = async ({ params, request, locals }) => {
  if (!teamIdSchema.safeParse(params.id).success) {
    throw error(400, "Invalid team ID format");
  }

  const session = await locals.auth();
  if (!session?.user?.id) {
    throw error(401, "Sign in to move resources");
  }

  const validation = await parseAndValidateBody(
    request,
    moveIntoTeamSchema,
    "Move into team",
  );
  if (!validation.success) {
    return validation.response;
  }

  const { counterIds, dashboardIds } = validation.data;
  const result = await moveResourcesIntoTeam(session.user.id, params.id, {
    counterIds,
    dashboardIds,
  });
  if (!result.ok) {
    logger.warn("Move into team rejected", {
      teamId: params.id,
      status: result.status,
      message: result.message,
    });
    throw error(result.status, result.message);
  }

  // Access changes with the new owner, so sockets must re-authorize
  for (const id of new Set(counterIds)) emitRoomRevoked("counter", id);
  for (const id of new Set(dashboardIds)) {
    emitDashboardUpdated(id);
    emitRoomRevoked("dashboard", id);
  }

  return json({ success: true });
};
