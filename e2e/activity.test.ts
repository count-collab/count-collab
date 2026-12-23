import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";
import {
  counterFollowers,
  counterHistory,
  counterMembers,
  counters,
  teamMembers,
  teams,
} from "../src/lib/db/schema";
import {
  authenticate,
  createTestUser,
  deleteCounters,
  deleteTeams,
  deleteUsers,
  type TestUser,
} from "./auth-helpers";

const DAY = 24 * 60 * 60 * 1000;

test.describe("activity", () => {
  let user: TestUser;
  let anna: TestUser;
  let teamId = "";
  let ids: Record<string, string> = {};

  test.beforeEach(async ({ context }) => {
    [user, anna] = await Promise.all([
      createTestUser("activity"),
      createTestUser("activity-anna"),
    ]);
    await authenticate(context, user);
    const [team] = await db
      .insert(teams)
      .values({ name: "Activity team", createdBy: anna.id })
      .returning({ id: teams.id });
    teamId = team.id;
    await db
      .insert(teamMembers)
      .values({ teamId, userId: user.id, role: "viewer" });
    const rows = await db
      .insert(counters)
      .values([
        { title: "Mine", ownerId: user.id },
        { title: "Direct", ownerId: anna.id },
        { title: "Team owned", ownerId: anna.id, teamId },
        { title: "Only saved", ownerId: anna.id },
        { title: "Unrelated", ownerId: anna.id },
      ])
      .returning({ id: counters.id, title: counters.title });
    ids = Object.fromEntries(rows.map((row) => [row.title, row.id]));
    await db
      .insert(counterMembers)
      .values({ counterId: ids.Direct, userId: user.id, role: "viewer" });
    await db
      .insert(counterFollowers)
      .values({ counterId: ids["Only saved"], userId: user.id });
  });

  test.afterEach(async () => {
    await deleteTeams([teamId]);
    await deleteCounters(Object.values(ids));
    await deleteUsers([user, anna]);
  });

  test("groups what others did and leaves out everything else", async ({
    page,
  }) => {
    const change = (
      title: string,
      changedBy: string | null,
      times: number,
      age = 0,
    ) =>
      Array.from({ length: times }, (_, i) => ({
        counterId: ids[title],
        previousValue: i,
        newValue: i + 1,
        changedBy,
        changedAt: new Date(Date.now() - age),
      }));
    await db
      .insert(counterHistory)
      .values([
        ...change("Mine", anna.id, 12),
        ...change("Mine", anna.id, 1, 3 * DAY),
        ...change("Mine", null, 3),
        ...change("Mine", user.id, 5),
        ...change("Direct", anna.id, 1),
        ...change("Team owned", anna.id, 2),
        ...change("Team owned", anna.id, 7, 31 * DAY),
        ...change("Only saved", anna.id, 4),
        ...change("Unrelated", anna.id, 4),
      ]);

    await page.goto("/activity");
    const items = page.getByRole("main").getByRole("listitem");
    const by = `@${anna.username}`;
    await expect(items).toHaveCount(5);
    await expect(
      items.filter({ hasText: `${by} counted 12 times on Mine` }),
    ).toHaveCount(1);
    await expect(
      items.filter({ hasText: `${by} counted once on Mine` }),
    ).toContainText("3d ago");
    await expect(
      items.filter({ hasText: "Guests counted 3 times on Mine" }),
    ).toHaveCount(1);
    await expect(
      items.filter({ hasText: `${by} counted once on Direct` }),
    ).toHaveCount(1);
    await expect(
      items.filter({ hasText: `${by} counted 2 times on Team owned` }),
    ).toHaveCount(1);
  });
});
