import {
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  expect,
  type Page,
  test,
} from "@playwright/test";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  counterMembers,
  counters,
  dashboardItems,
  dashboards,
  type TeamMemberRole,
  teamMembers,
  teams,
} from "../src/lib/db/schema";
import {
  authenticate,
  createTestUser,
  deleteCounters,
  deleteTeams,
  deleteUsers,
  newAuthedContext,
  type TestUser,
} from "./auth-helpers";

let owner: TestUser;
let member: TestUser;
let outsider: TestUser;
let extraUsers: TestUser[];
let teamIds: string[];
let counterIds: string[];
let contexts: BrowserContext[];

test.beforeEach(async () => {
  extraUsers = [];
  teamIds = [];
  counterIds = [];
  contexts = [];
  owner = await createTestUser("owner");
  member = await createTestUser("member");
  outsider = await createTestUser("outsider");
});

test.afterEach(async () => {
  await Promise.all(contexts.map((c) => c.close()));
  await deleteCounters(counterIds);
  await deleteTeams(teamIds);
  await deleteUsers([owner, member, outsider, ...extraUsers]);
});

async function seedTeam(
  members: [TestUser, TeamMemberRole][] = [],
): Promise<{ id: string; name: string }> {
  const name = `E2E Team ${Math.random().toString(16).slice(2, 8)}`;
  const [team] = await db
    .insert(teams)
    .values({ name, createdBy: owner.id })
    .returning({ id: teams.id });
  teamIds.push(team.id);

  await db
    .insert(teamMembers)
    .values(
      [[owner, "owner"] as [TestUser, TeamMemberRole], ...members].map(
        ([user, role]) => ({ teamId: team.id, userId: user.id, role }),
      ),
    );
  return { id: team.id, name };
}

async function seedPrivateCounter(values: {
  teamId?: string;
  ownerId?: string;
}): Promise<{ id: string; title: string }> {
  const title = `E2E Team Counter ${Math.random().toString(16).slice(2, 8)}`;
  const [counter] = await db
    .insert(counters)
    .values({
      title,
      visibilityMode: "private",
      isPublic: 0,
      cooldownEnabled: false,
      ...values,
    })
    .returning({ id: counters.id });
  counterIds.push(counter.id);
  return { id: counter.id, title };
}

async function requestAs(
  browser: Browser,
  user: TestUser,
): Promise<APIRequestContext> {
  const context = await newAuthedContext(browser, user);
  contexts.push(context);
  return context.request;
}

// SvelteKit renders its route announcer only after the client app has mounted
async function waitForHydration(page: Page): Promise<void> {
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
}

async function getRole(
  teamId: string,
  userId: string,
): Promise<TeamMemberRole | null> {
  const [row] = await db
    .select({ role: teamMembers.role })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)));
  return row?.role ?? null;
}

test("private team counter: viewer can view but not increment, incrementer can increment, outsider gets 404", async ({
  browser,
}) => {
  const viewer = member;
  const incrementer = await createTestUser("incr");
  extraUsers.push(incrementer);

  const team = await seedTeam([
    [viewer, "viewer"],
    [incrementer, "incrementer"],
  ]);
  const counter = await seedPrivateCounter({ teamId: team.id });

  const viewerContext = await newAuthedContext(browser, viewer);
  contexts.push(viewerContext);
  const viewerPage = await viewerContext.newPage();
  const viewResponse = await viewerPage.goto(`/c/${counter.id}`);
  expect(viewResponse?.status()).toBe(200);
  await expect(viewerPage.getByText(counter.title).first()).toBeVisible();

  const viewerIncrement = await viewerContext.request.post(
    `/api/counters/${counter.id}`,
  );
  expect(viewerIncrement.status()).toBe(403);

  const incrementerRequest = await requestAs(browser, incrementer);
  // Private counters have a 100ms debounce, so retry briefly on 429
  await expect
    .poll(
      async () =>
        (await incrementerRequest.post(`/api/counters/${counter.id}`)).status(),
      { intervals: [200, 200, 500] },
    )
    .toBe(200);

  const outsiderRequest = await requestAs(browser, outsider);
  expect((await outsiderRequest.get(`/c/${counter.id}`)).status()).toBe(404);
  expect((await outsiderRequest.get(`/t/${team.id}`)).status()).toBe(404);
  expect(
    (await outsiderRequest.post(`/api/counters/${counter.id}`)).status(),
  ).toBe(404);
});

test("invite flow: owner invites member as editor, member accepts and shows in Members tab", async ({
  browser,
}) => {
  const team = await seedTeam();
  const ownerContext = await newAuthedContext(browser, owner);
  contexts.push(ownerContext);
  const ownerRequest = ownerContext.request;
  const memberRequest = await requestAs(browser, member);

  const invite = await ownerRequest.post(`/t/${team.id}/members`, {
    data: { username: member.username, role: "editor" },
  });
  // 200 for every username, so the response does not reveal which accounts exist
  expect(invite.status()).toBe(200);

  // Not a member until the invitation is accepted
  expect((await memberRequest.get(`/t/${team.id}`)).status()).toBe(404);

  const accept = await memberRequest.post(`/api/invitations/team/${team.id}`);
  expect(accept.status()).toBe(201);
  expect(await accept.json()).toMatchObject({ role: "editor" });

  const page = await ownerContext.newPage();
  await page.goto(`/t/${team.id}`);
  await waitForHydration(page);
  const membersTab = page.getByRole("tab", { name: /Members/ });
  await membersTab.click();
  await expect(membersTab).toHaveAttribute("aria-selected", "true");
  const panel = page.getByRole("tabpanel", { name: /Members/ });
  await expect(panel.getByRole("heading", { name: "Members" })).toBeVisible();
  await expect(panel.getByText(member.username, { exact: true })).toBeVisible();

  // Managers get the invite and join link sections next to the member list
  await expect(
    panel.getByRole("heading", { name: "Invite member" }),
  ).toBeVisible();
  await expect(panel.getByRole("heading", { name: "Join link" })).toBeVisible();
  await expect(
    panel.getByRole("switch", { name: "Enable join link" }),
  ).toHaveAttribute("aria-checked", "false");

  await page.getByRole("button", { name: "Settings" }).click();
  const settings = page.getByRole("dialog", { name: "Team Settings" });
  await expect(settings).toBeVisible();
  await expect(settings.getByLabel("Team name")).toHaveValue(team.name);

  // Accepting twice fails because the invitation is gone
  expect(
    (await memberRequest.post(`/api/invitations/team/${team.id}`)).status(),
  ).toBe(404);
});

test("join link: outsider joins as incrementer, rotated link invalidates old token", async ({
  browser,
}) => {
  const team = await seedTeam();
  const ownerRequest = await requestAs(browser, owner);
  const outsiderRequest = await requestAs(browser, outsider);
  const memberRequest = await requestAs(browser, member);

  const enable = await ownerRequest.post(`/api/teams/${team.id}/join-link`);
  expect(enable.status()).toBe(200);
  const { token: oldToken } = await enable.json();
  expect(oldToken).toBeTruthy();

  const setRole = await ownerRequest.patch(`/api/teams/${team.id}/join-link`, {
    data: { role: "incrementer" },
  });
  expect(setRole.status()).toBe(200);

  // Non-managers can't touch the join link
  expect(
    (await outsiderRequest.post(`/api/teams/${team.id}/join-link`)).status(),
  ).toBe(404);

  const join = await outsiderRequest.post(`/api/teams/${team.id}/join`, {
    data: { token: oldToken },
  });
  expect(join.status()).toBe(200);
  expect(await join.json()).toMatchObject({ alreadyMember: false });
  expect(await getRole(team.id, outsider.id)).toBe("incrementer");

  const rotate = await ownerRequest.post(`/api/teams/${team.id}/join-link`);
  expect(rotate.status()).toBe(200);
  const { token: newToken } = await rotate.json();
  expect(newToken).not.toBe(oldToken);

  const staleJoin = await memberRequest.post(`/api/teams/${team.id}/join`, {
    data: { token: oldToken },
  });
  expect(staleJoin.status()).toBe(404);
  expect(await getRole(team.id, member.id)).toBeNull();

  const freshJoin = await memberRequest.post(`/api/teams/${team.id}/join`, {
    data: { token: newToken },
  });
  expect(freshJoin.status()).toBe(200);
  expect(await getRole(team.id, member.id)).toBe("incrementer");
});

test("admin cannot promote to owner, last owner cannot leave", async ({
  browser,
}) => {
  const admin = member;
  const team = await seedTeam([
    [admin, "admin"],
    [outsider, "viewer"],
  ]);
  const adminRequest = await requestAs(browser, admin);
  const ownerRequest = await requestAs(browser, owner);

  const promoteOther = await adminRequest.patch(
    `/t/${team.id}/members/${outsider.id}`,
    { data: { role: "owner" } },
  );
  expect(promoteOther.status()).toBe(403);

  const promoteSelf = await adminRequest.patch(
    `/t/${team.id}/members/${admin.id}`,
    { data: { role: "owner" } },
  );
  expect(promoteSelf.status()).toBe(403);
  expect(await getRole(team.id, outsider.id)).toBe("viewer");
  expect(await getRole(team.id, admin.id)).toBe("admin");

  // Admin may still change non-owner roles
  const promoteToEditor = await adminRequest.patch(
    `/t/${team.id}/members/${outsider.id}`,
    { data: { role: "editor" } },
  );
  expect(promoteToEditor.status()).toBe(200);

  const leave = await ownerRequest.delete(`/t/${team.id}/members/${owner.id}`);
  expect(leave.status()).toBe(409);
  expect(await getRole(team.id, owner.id)).toBe("owner");
});

test("transfer: moving a personal counter into a team grants access, moving it back revokes it", async ({
  browser,
}) => {
  const team = await seedTeam([[member, "viewer"]]);
  const counter = await seedPrivateCounter({ ownerId: owner.id });
  const ownerRequest = await requestAs(browser, owner);
  const memberRequest = await requestAs(browser, member);

  expect((await memberRequest.get(`/c/${counter.id}`)).status()).toBe(404);

  const toTeam = await ownerRequest.post(
    `/api/counters/${counter.id}/transfer`,
    { data: { teamId: team.id } },
  );
  expect(toTeam.status()).toBe(200);
  const [moved] = await db
    .select({ teamId: counters.teamId })
    .from(counters)
    .where(eq(counters.id, counter.id));
  expect(moved.teamId).toBe(team.id);

  expect((await memberRequest.get(`/c/${counter.id}`)).status()).toBe(200);

  // A viewer can't move the counter out of the team
  expect(
    (
      await memberRequest.post(`/api/counters/${counter.id}/transfer`, {
        data: { teamId: null },
      })
    ).status(),
  ).toBe(403);

  const toPersonal = await ownerRequest.post(
    `/api/counters/${counter.id}/transfer`,
    { data: { teamId: null } },
  );
  expect(toPersonal.status()).toBe(200);
  const [back] = await db
    .select({ teamId: counters.teamId, ownerId: counters.ownerId })
    .from(counters)
    .where(eq(counters.id, counter.id));
  expect(back).toEqual({ teamId: null, ownerId: owner.id });

  expect((await memberRequest.get(`/c/${counter.id}`)).status()).toBe(404);
});

test("team deletion requires the exact name and removes team counters", async ({
  browser,
}) => {
  const team = await seedTeam([[member, "admin"]]);
  const counter = await seedPrivateCounter({ teamId: team.id });
  const ownerRequest = await requestAs(browser, owner);
  const adminRequest = await requestAs(browser, member);

  const wrongName = await ownerRequest.delete(`/api/teams/${team.id}`, {
    data: { confirmName: `${team.name} nope` },
  });
  expect(wrongName.status()).toBe(400);

  // Only owners may delete
  const byAdmin = await adminRequest.delete(`/api/teams/${team.id}`, {
    data: { confirmName: team.name },
  });
  expect(byAdmin.status()).toBe(403);

  expect(
    await db.select({ id: teams.id }).from(teams).where(eq(teams.id, team.id)),
  ).toHaveLength(1);

  const deleted = await ownerRequest.delete(`/api/teams/${team.id}`, {
    data: { confirmName: team.name },
  });
  expect(deleted.status()).toBe(200);
  expect(await deleted.json()).toMatchObject({
    success: true,
    counterIds: [counter.id],
  });

  expect(
    await db.select({ id: teams.id }).from(teams).where(eq(teams.id, team.id)),
  ).toHaveLength(0);
  expect(
    await db
      .select({ id: counters.id })
      .from(counters)
      .where(eq(counters.id, counter.id)),
  ).toHaveLength(0);
  expect(
    await db
      .select({ id: teamMembers.id })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, team.id)),
  ).toHaveLength(0);
});

test("UI: create a team from the Teams tab and land on the team page", async ({
  context,
  page,
}) => {
  await authenticate(context, owner);
  const teamName = `E2E UI Team ${Math.random().toString(16).slice(2, 8)}`;

  await page.goto("/home");
  await waitForHydration(page);
  await page
    .getByRole("navigation", { name: "Your collection" })
    .getByRole("link", { name: "Teams" })
    .click();
  await expect(page).toHaveURL(/\/home\?tab=teams$/);

  await page.getByRole("link", { name: "Create your first team" }).click();
  await expect(page).toHaveURL(/\/create\?type=team$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Name your team" }),
  ).toBeVisible();

  // Empty name is rejected client-side and the wizard stays on this step
  const nameInput = page.getByLabel("Team name");
  await page.getByRole("button", { name: "Create team" }).click();
  await expect(page.getByRole("alert")).toHaveText("Name is required");
  await expect(nameInput).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/create\?type=team$/);

  await nameInput.fill(teamName);
  await page.getByRole("button", { name: "Create team" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Invite members" }),
  ).toBeVisible();
  // The team already exists, so the wizard offers no way back
  await expect(page.getByRole("button", { name: /Back/ })).toBeHidden();
  await page.getByRole("button", { name: "Finish" }).click();

  await expect(page).toHaveURL(/\/t\/[0-9a-f-]{36}\/e2e-ui-team-/);
  const teamId = new URL(page.url()).pathname.split("/")[2];
  teamIds.push(teamId);

  await expect(
    page.getByRole("heading", { level: 1, name: teamName }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: /Counters/ })).toBeVisible();
  expect(await getRole(teamId, owner.id)).toBe("owner");
});

test("move: an editor brings several counters into a team, all or none", async ({
  browser,
}) => {
  const team = await seedTeam([[member, "editor"]]);
  const mine = await Promise.all(
    [1, 2, 3].map(() => seedPrivateCounter({ ownerId: member.id })),
  );
  const foreign = await seedPrivateCounter({ ownerId: owner.id });
  const context = await newAuthedContext(browser, member);
  contexts.push(context);
  const teamOf = async (ids: string[]) =>
    (
      await db
        .select({ teamId: counters.teamId })
        .from(counters)
        .where(inArray(counters.id, ids))
    ).map((row) => row.teamId);

  // One item the actor doesn't own keeps everything in place
  const rejected = await context.request.post(
    `/api/teams/${team.id}/resources`,
    { data: { counterIds: [mine[0].id, foreign.id] } },
  );
  expect(rejected.status()).toBe(403);
  expect(await rejected.text()).not.toContain(foreign.title);
  expect(await teamOf([mine[0].id, foreign.id])).toEqual([null, null]);

  const page = await context.newPage();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/t/${team.id}`);
  await waitForHydration(page);
  const tabs = page.getByRole("tablist", { name: "Team sections" });
  expect(
    await tabs.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(0);
  await expect(tabs.getByRole("tab", { name: /Members/ })).toBeInViewport({
    ratio: 1,
  });
  await page.getByRole("button", { name: "Move existing" }).click();
  const overlay = page.getByRole("dialog", { name: /^Move counters to/ });
  await expect(overlay.getByText(foreign.title)).toHaveCount(0);
  // The whole card is the touch target
  await overlay.getByText(mine[0].title).click();
  await expect(
    overlay.getByRole("checkbox", { name: mine[0].title }),
  ).toBeChecked();
  // The selection survives a search
  await overlay.getByRole("searchbox").fill(mine[1].title);
  await expect(
    overlay.getByRole("checkbox", { name: mine[0].title }),
  ).toHaveCount(0);
  await overlay.getByText(mine[1].title).click();
  await expect(overlay.getByText("2 selected")).toBeVisible();
  await overlay.getByRole("button", { name: "Continue" }).click();

  const confirm = page.getByRole("dialog", { name: "Move 2 counters?" });
  await expect(confirm).toContainText("You won't be able to move them back");
  await confirm.getByRole("button", { name: "Move", exact: true }).click();

  await expect(page.getByText(/^Moved 2 counters to/)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: mine[1].title }),
  ).toBeVisible();
  expect(await teamOf([mine[0].id, mine[1].id])).toEqual([team.id, team.id]);
  expect(await teamOf([mine[2].id])).toEqual([null]);
});

test("move: dashboards bring the selected counters along", async ({
  browser,
}) => {
  const team = await seedTeam();
  const [along, staying] = await Promise.all([
    seedPrivateCounter({ ownerId: owner.id }),
    seedPrivateCounter({ ownerId: owner.id }),
  ]);
  await db
    .update(counters)
    .set({ title: `${along.title} ${"with a long name ".repeat(6)}` })
    .where(eq(counters.id, along.id));
  const [dashboard] = await db
    .insert(dashboards)
    .values({ title: "E2E move board", ownerId: owner.id })
    .returning({ id: dashboards.id });
  await db.insert(dashboardItems).values(
    [along, staying].map((counter, positionX) => ({
      dashboardId: dashboard.id,
      counterId: counter.id,
      positionX,
    })),
  );
  const context = await newAuthedContext(browser, owner);
  contexts.push(context);
  const page = await context.newPage();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/t/${team.id}?tab=dashboards`);
  await waitForHydration(page);

  await page.getByRole("button", { name: "Move existing" }).click();
  await page.getByText("E2E move board").click();
  await page.getByRole("button", { name: "Continue" }).click();
  const confirm = page.getByRole("dialog", { name: "Move 1 dashboard?" });
  expect(
    await confirm
      .getByRole("group")
      .evaluate((el) => el.getBoundingClientRect().right),
  ).toBeLessThanOrEqual(320);
  await confirm.getByText(staying.title).click();
  await expect(
    confirm.getByRole("checkbox", { name: staying.title }),
  ).not.toBeChecked();
  await confirm.getByRole("button", { name: "Move", exact: true }).click();
  await expect(page.getByText(/^Moved 1 dashboard to/)).toBeVisible();

  const rows = await db
    .select({ id: counters.id, teamId: counters.teamId })
    .from(counters)
    .where(inArray(counters.id, [along.id, staying.id]));
  expect(rows.find((row) => row.id === along.id)?.teamId).toBe(team.id);
  expect(rows.find((row) => row.id === staying.id)?.teamId).toBeNull();
});

test("move: owners move a counter from its page, admins don't get the option", async ({
  browser,
}) => {
  const admin = await createTestUser("move-admin");
  extraUsers.push(admin);
  const team = await seedTeam([[admin, "admin"]]);
  const counter = await seedPrivateCounter({ ownerId: owner.id });
  const ownerContext = await newAuthedContext(browser, owner);
  contexts.push(ownerContext);
  const page = await ownerContext.newPage();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/c/${counter.id}`);
  await waitForHydration(page);

  // The hint in member management leads to the same dialog
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("button", { name: "People with access" }).click();
  await page
    .getByRole("button", { name: "Move this counter to a team" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Move to team" });
  await dialog.getByRole("group").getByText(team.name).click();
  await expect(
    dialog.getByRole("radio", { name: new RegExp(`^${team.name}`) }),
  ).toBeChecked();
  await dialog.getByRole("button", { name: "Move", exact: true }).click();
  await expect(page.getByText(/^Moved to/)).toBeVisible();

  const adminContext = await newAuthedContext(browser, admin);
  contexts.push(adminContext);
  const adminPage = await adminContext.newPage();
  await adminPage.goto(`/c/${counter.id}`);
  await waitForHydration(adminPage);
  await adminPage.getByRole("button", { name: "Counter actions" }).click();
  await expect(
    adminPage.getByRole("button", { name: "Edit", exact: true }),
  ).toBeVisible();
  await expect(
    adminPage.getByRole("button", { name: "Move to team" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Counter actions" }).click();
  await page.getByRole("button", { name: "Move to team" }).click();
  const back = page.getByRole("dialog", { name: "Move counter" });
  await expect(back).toContainText("The current link stops working");
  await expect(back.getByRole("radio", { name: /^Personal/ })).toBeChecked();
  await back.getByRole("button", { name: "Move", exact: true }).click();
  await expect(page.getByText("Moved to your personal items.")).toBeVisible();
  expect((await adminPage.goto(`/c/${counter.id}`))?.status()).toBe(404);
});

test("team page: members count directly, viewers only where they may", async ({
  browser,
}) => {
  const viewer = await createTestUser("team-viewer");
  extraUsers.push(viewer);
  const team = await seedTeam([
    [member, "incrementer"],
    [viewer, "viewer"],
  ]);
  const [teamOnly, alsoDirect] = await Promise.all([
    seedPrivateCounter({ teamId: team.id }),
    seedPrivateCounter({ teamId: team.id }),
  ]);
  await db.insert(counterMembers).values({
    counterId: alsoDirect.id,
    userId: viewer.id,
    role: "incrementer",
  });
  const open = async (user: TestUser) => {
    const context = await newAuthedContext(browser, user);
    contexts.push(context);
    const page = await context.newPage();
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/t/${team.id}`);
    await waitForHydration(page);
    return page;
  };
  const memberPage = await open(member);
  const viewerPage = await open(viewer);
  const value = (page: Page) =>
    page
      .getByRole("main")
      .getByRole("listitem")
      .filter({ hasText: teamOnly.title })
      .getByLabel("1", { exact: true });
  // Room subscriptions need a moment after hydration
  await viewerPage.waitForTimeout(1000);

  await memberPage
    .getByRole("button", { name: `Add one to ${teamOnly.title}` })
    .click();
  await expect(value(memberPage)).toBeVisible();
  await expect(memberPage).toHaveURL(new RegExp(`/t/${team.id}`));

  // The viewer sees the change live, but can only count where they have a direct role
  await expect(value(viewerPage)).toBeVisible();
  await expect(
    viewerPage.getByRole("button", { name: `Add one to ${teamOnly.title}` }),
  ).toHaveCount(0);
  await expect(
    viewerPage.getByRole("button", { name: `Add one to ${alsoDirect.title}` }),
  ).toBeVisible();
});

test("team page: long texts and the actions menu on a phone", async ({
  browser,
}) => {
  const team = await seedTeam([[member, "editor"]]);
  await db
    .update(teams)
    .set({ description: "We count everything on the third floor. ".repeat(8) })
    .where(eq(teams.id, team.id));
  const context = await newAuthedContext(browser, owner);
  contexts.push(context);
  const page = await context.newPage();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/t/${team.id}`);
  await waitForHydration(page);

  await expect(page.getByText(/^Created/)).toBeHidden();
  await expect(page.getByRole("link", { name: /New counter/ })).toBeInViewport();
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByText(/^Created/)).toBeVisible();

  const menu = page.getByRole("button", { name: "Team actions" });
  await menu.click();
  await page.getByRole("button", { name: "Settings" }).click();
  const settings = page.getByRole("dialog", { name: "Team Settings" });
  await expect(settings).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
  await expect(menu).toBeFocused();

  await menu.click();
  await page.getByRole("button", { name: "Leave team" }).click();
  await expect(page.getByRole("dialog", { name: "Leave team?" })).toBeVisible();
});
