import { expect, type Page, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  counters,
  permissions,
  rolePermissions,
  roles,
  teamInvitations,
  teamMembers,
  teams,
  users,
} from "../src/lib/db/schema";
import {
  authenticate,
  createTestUser,
  deleteCounters,
  deleteTeams,
  deleteUsers,
  type TestUser,
} from "./auth-helpers";

const PHONE = { width: 320, height: 640 };
const DESKTOP = { width: 1200, height: 800 };

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
}

const mainNav = (page: Page) =>
  page.getByRole("navigation", { name: "Main navigation" });

test("signed-out visitors get a bottom bar on phones", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, "/browse");
  const nav = mainNav(page);

  await expect(nav.getByRole("link")).toHaveText([
    "Home",
    "Browse",
    "",
    "Activity",
    "Sign in",
  ]);
  await expect(nav.getByRole("link", { name: "Browse" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const link of await nav.getByRole("link").all()) {
    const bounds = await link.boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }
  await expect(page.getByRole("button", { name: "Toggle menu" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("button", { name: /Theme:/ })).toBeVisible();

  // Phones only get the small legal and version footer
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Imprint" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Features" })).toBeHidden();

  // The end of the page is not covered by the bar
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const footerEnd = await page
    .getByRole("contentinfo")
    .evaluate((footer) => footer.getBoundingClientRect().bottom);
  const bar = await nav.boundingBox();
  expect(footerEnd).toBeLessThanOrEqual((bar?.y ?? 0) + 1);

  // Marketing pages keep the full footer
  await open(page, "/features");
  await expect(footer.getByRole("link", { name: "Features" })).toBeVisible();
});

test("Activity asks signed-out visitors to sign in", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, "/browse");
  const activity = mainNav(page).getByRole("link", { name: "Activity" });
  const signIn = mainNav(page).getByRole("link", { name: "Sign in" });
  await activity.click();

  await expect(page).toHaveURL("/login?redirectTo=%2Factivity");
  await expect(
    page.getByText("Sign in to see activity on your counters."),
  ).toBeVisible();
  await expect(activity).toHaveAttribute("aria-current", "page");
  await expect(signIn).not.toHaveAttribute("aria-current");

  await signIn.click();
  await expect(page).toHaveURL("/login");
  await expect(signIn).toHaveAttribute("aria-current", "page");
  await expect(activity).not.toHaveAttribute("aria-current");

  await activity.click();
  await expect(activity).toHaveAttribute("aria-current", "page");
  await expect(signIn).not.toHaveAttribute("aria-current");
});

test("the create sheet leads signed-out visitors through sign-in", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await open(page, "/browse");
  await mainNav(page).getByRole("link", { name: "Create" }).click();

  const sheet = page.getByRole("dialog", { name: "Create" });
  await expect(sheet.getByRole("link", { name: /^Team/ })).toHaveAttribute(
    "href",
    "/login?redirectTo=%2Fcreate%3Ftype%3Dteam",
  );
  await sheet.getByRole("link", { name: /^Counter/ }).click();
  await expect(page).toHaveURL(/\/create\?type=counter$/);
  await expect(sheet).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Who can access your counter?" }),
  ).toBeVisible();
});

test("the guest creation action fits above the phone bar", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, "/create");
  const main = page.getByRole("main");
  for (const name of [/^Counter/, /^Public/, /^Increment only/]) {
    await main.getByRole("button", { name }).press("Enter");
  }
  await expect(
    main.getByRole("heading", { name: "Name your counter" }),
  ).toBeFocused();
  const name = main.getByLabel("Counter name");
  const description = main.getByLabel("Description (optional)");
  for (const field of [name, description]) {
    await expect(field).toHaveCSS("border-width", "0px 0px 2px");
    const idle = await field.evaluate((el) => getComputedStyle(el).borderBottomColor);
    await field.focus();
    await expect(field).not.toHaveCSS("border-bottom-color", idle);
    await field.blur();
    await expect(field).toHaveCSS("border-bottom-color", idle);
  }
  const submit = main.getByRole("button", { name: "Create counter" });
  await expect(submit).toBeInViewport({ ratio: 1 });
  const bar = await mainNav(page).boundingBox();
  const button = await submit.boundingBox();
  if (!button || !bar) throw new Error("Create button or bar is not visible");
  expect(button.y + button.height).toBeLessThanOrEqual(bar.y);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the bar stays clear of the count button", async ({ page }) => {
  const [counter] = await db
    .insert(counters)
    .values({
      title: "A long counter title that needs several lines on a phone",
      description: "Count every meeting once. ".repeat(12),
    })
    .returning({ id: counters.id });
  try {
    await page.setViewportSize(PHONE);
    await open(page, `/c/${counter.id}`);
    const button = await page
      .getByRole("button", { name: "Increment counter" })
      .boundingBox();
    const bar = await mainNav(page).boundingBox();
    if (!button || !bar) throw new Error("Button or bar is not visible");
    expect(bar.y - (button.y + button.height)).toBeGreaterThanOrEqual(24);
  } finally {
    await deleteCounters([counter.id]);
  }
});

test("signed-out visitors get the same areas on desktop", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await open(page, "/browse");
  const nav = mainNav(page);
  for (const name of ["Home", "Browse", "Create", "Sign in"]) {
    await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(nav.getByRole("button", { name: /Theme:/ })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Activity" })).toHaveCount(0);
});

test("marking the current area does not move the top bar items", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await open(page, "/login");
  const nav = mainNav(page);
  const positions = async () => {
    const boxes = [];
    for (const name of ["Home", "Browse", "Create"]) {
      boxes.push(
        await nav.getByRole("link", { name, exact: true }).boundingBox(),
      );
    }
    return boxes;
  };
  const unmarked = await positions();

  for (const name of ["Home", "Browse"]) {
    const link = nav.getByRole("link", { name, exact: true });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(link).toHaveCSS("font-weight", "600");
    expect(await positions()).toEqual(unmarked);
  }
});

test("old addresses lead to the new pages", async ({ page }) => {
  await page.goto("/counters?q=coffee&sort=newest");
  await expect(page).toHaveURL("/browse?type=counters&q=coffee&sort=newest");
  await page.goto("/dashboards");
  await expect(page).toHaveURL("/browse?type=dashboards");
  await page.goto("/my");
  await expect(page).toHaveURL("/home");
  await page.goto("/invitations");
  await expect(page).toHaveURL("/login?redirectTo=%2Factivity");
});

test.describe("signed-in navigation", () => {
  let user: TestUser;
  let createdRoleId: number | undefined;
  let createdPermissionId: number | undefined;
  const teamIds: string[] = [];

  test.beforeEach(async ({ context }) => {
    user = await createTestUser("navigation");
    await authenticate(context, user);
  });

  test.afterEach(async () => {
    await deleteTeams(teamIds);
    teamIds.length = 0;
    await deleteUsers([user]);
    if (createdRoleId !== undefined) {
      await db.delete(roles).where(eq(roles.id, createdRoleId));
      createdRoleId = undefined;
    }
    if (createdPermissionId !== undefined) {
      await db
        .delete(permissions)
        .where(eq(permissions.id, createdPermissionId));
      createdPermissionId = undefined;
    }
  });

  test("shows invitations in the bar and lets users accept them", async ({
    page,
  }) => {
    const inviter = await createTestUser("nav-inviter");
    const [valid, outdated] = await db
      .insert(teams)
      .values([
        { name: "Navigation test team", createdBy: inviter.id },
        { name: "Outdated test team", createdBy: inviter.id },
      ])
      .returning({ id: teams.id });
    teamIds.push(valid.id, outdated.id);
    // The inviter is no longer a member of the second team
    await db
      .insert(teamMembers)
      .values({ teamId: valid.id, userId: inviter.id, role: "owner" });
    await db.insert(teamInvitations).values(
      [valid, outdated].map((team) => ({
        teamId: team.id,
        userId: user.id,
        invitedBy: inviter.id,
      })),
    );

    await page.setViewportSize(PHONE);
    await open(page, "/home");
    const nav = mainNav(page);
    await expect(nav.getByRole("link")).toHaveCount(5);
    await nav
      .getByRole("link", { name: "Activity, 2 pending invitations" })
      .click();

    await expect(page).toHaveURL("/activity");
    const invitation = (name: string) =>
      page.getByRole("main").getByRole("listitem").filter({ hasText: name });
    await invitation("Outdated test team")
      .getByRole("button", { name: "Accept" })
      .click();
    await expect(
      page.getByText("This invitation is no longer valid."),
    ).toBeVisible();
    await expect(invitation("Outdated test team")).toHaveCount(0);
    await invitation("Navigation test team")
      .getByRole("button", { name: "Accept" })
      .click();
    await expect(page.getByText("Nothing new yet")).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Activity", exact: true }),
    ).toBeVisible();

    await open(page, "/home?tab=teams");
    await expect(
      page.getByRole("link", { name: /Navigation test team/ }),
    ).toBeVisible();
    await deleteUsers([inviter]);
  });

  test("gives the top bar buttons one size", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, "/home");

    const sizes = [];
    const nav = mainNav(page);
    for (const control of [
      nav.getByRole("link", { name: "Create", exact: true }),
      nav.getByRole("link", { name: "Activity", exact: true }),
      nav.getByRole("button", { name: user.username }),
    ]) {
      sizes.push({
        height: (await control.boundingBox())?.height,
        iconSize: await control
          .locator("ion-icon")
          .first()
          .evaluate((icon) => getComputedStyle(icon).fontSize),
        text: await control.evaluate((element) => {
          const { fontSize, fontWeight } = getComputedStyle(element);
          return `${fontSize} ${fontWeight}`;
        }),
      });
    }

    expect(sizes[0].height).toBeGreaterThan(0);
    expect(sizes[1]).toEqual(sizes[0]);
    expect(sizes[2]).toEqual(sizes[0]);

    const activity = mainNav(page).getByRole("link", {
      name: "Activity",
      exact: true,
    });
    await expect(activity).toHaveText("");
    expect((await activity.boundingBox())?.width).toBe(sizes[0].height);
  });

  test("keeps the theme chosen in Settings", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, "/me");
    await expect(
      page.getByRole("heading", { name: `@${user.username}` }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);

    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByText("Dark", { exact: true }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
    await expect(mainNav(page).getByRole("link", { name: "Me", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("shows the admin link on Me to admins", async ({ page }) => {
    const [newPermission] = await db
      .insert(permissions)
      .values({ name: "user:manage" })
      .onConflictDoNothing()
      .returning({ id: permissions.id });
    createdPermissionId = newPermission?.id;
    const [permission] = await db
      .select({ id: permissions.id })
      .from(permissions)
      .where(eq(permissions.name, "user:manage"))
      .limit(1);
    const [adminRole] = await db
      .insert(roles)
      .values({ name: `navigation-admin-${user.id}` })
      .returning({ id: roles.id });
    createdRoleId = adminRole.id;
    await db.insert(rolePermissions).values({
      roleId: adminRole.id,
      permissionId: permission.id,
    });
    await db
      .update(users)
      .set({ roleId: adminRole.id })
      .where(eq(users.id, user.id));

    await page.setViewportSize(DESKTOP);
    await open(page, "/home");
    await mainNav(page).getByRole("button", { name: user.username }).click();
    await mainNav(page)
      .getByRole("link", { name: "Profile", exact: true })
      .click();
    await expect(page).toHaveURL("/me");
    await page.getByRole("main").getByRole("link", { name: "Admin" }).click();
    await expect(page).toHaveURL("/admin");
  });
});
