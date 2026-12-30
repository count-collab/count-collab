import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGoto, mockPage, fetchMock } = vi.hoisted(() => ({
  mockGoto: vi.fn(async () => {}),
  mockPage: { url: new URL("http://localhost/create") },
  fetchMock: vi.fn(),
}));

vi.mock("$app/environment", () => ({ browser: false }));
vi.mock("$app/navigation", () => ({ goto: mockGoto }));
vi.mock("$app/stores", async () => {
  const { readable } = await import("svelte/store");
  return { page: readable(mockPage) };
});
vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));

vi.stubGlobal("fetch", fetchMock);

const { default: Page } = await import("./+page.svelte");

type Team = {
  id: string;
  name: string;
  role: "editor" | "admin" | "owner";
  memberCount: number;
  counterCount: number;
  dashboardCount: number;
};

const alpha: Team = {
  id: "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e",
  name: "Alpha",
  role: "owner",
  memberCount: 3,
  counterCount: 2,
  dashboardCount: 1,
};

function renderPage({
  teams = [] as Team[],
  preselectedType = null as "counter" | "dashboard" | "team" | null,
  loggedIn = true,
  search = "",
  guestCounterLimits = {
    creation: { maxRequests: 2, windowMs: 60000 },
    increment: { maxRequests: 1, windowMs: 30000 },
    inactivityDays: 30,
  },
} = {}) {
  mockPage.url = new URL(`http://localhost/create${search}`);
  return render(Page, {
    props: {
      data: {
        session: loggedIn ? { user: { id: "user-1" } } : null,
        teams,
        preselectedType,
        guestCounterLimits: loggedIn ? null : guestCounterLimits,
      } as never,
      params: {},
      form: null as never,
    },
  });
}

function respondOnce(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function totalSteps() {
  return Number(
    screen
      .getByRole("progressbar", { name: "Creation progress" })
      .getAttribute("max"),
  );
}

function lastRequest() {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return { url, body: JSON.parse(init.body as string) };
}

async function waitForStep(heading: string | RegExp) {
  await waitFor(() => {
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toMatch(heading);
  });
}

async function createTeam(name = "New Team") {
  respondOnce(201, { id: "team-9", name });
  await fireEvent.input(screen.getByLabelText("Team name"), {
    target: { value: name },
  });
  await fireEvent.click(screen.getByRole("button", { name: "Create team" }));
  await waitForStep("Invite members");
}

describe("Create page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("integrates expandable guest limits into visibility and final creation steps", async () => {
    renderPage({
      loggedIn: false,
      guestCounterLimits: {
        creation: { maxRequests: 7, windowMs: 90000 },
        increment: { maxRequests: 1, windowMs: 12500 },
        inactivityDays: 30,
      },
    });
    const noticeName = "Guest counter limits";
    expect(
      screen.queryByRole("complementary", { name: noticeName }),
    ).toBeNull();

    await fireEvent.click(screen.getByRole("button", { name: /^Counter/ }));
    await waitForStep("Who can access your counter?");

    const notice = screen.getByRole("complementary", { name: noticeName });
    const details = notice.querySelector("details");
    expect(details?.open).toBe(false);
    expect(details?.querySelector("summary")?.textContent).toContain("12.5s");
    expect(details?.querySelector("summary")?.textContent).toContain(
      "30-day inactivity cleanup",
    );
    await fireEvent.click(within(notice).getByText("Guest limits"));
    expect(details?.open).toBe(true);
    const noticeText = notice.textContent?.replace(/\s+/g, " ");
    expect(noticeText).toContain("30 days without a count change");
    expect(noticeText).toContain("Viewing it does not reset");
    expect(noticeText).toContain("12.5s");
    expect(noticeText).toContain("7 counters per 90s");
    expect(noticeText).toContain("shared across public counters");
    expect(noticeText).toContain("will not automatically claim");
    expect(
      within(notice)
        .getByRole("link", { name: "Sign in before creating" })
        .getAttribute("href"),
    ).toBe("/login?redirectTo=%2Fcreate");

    await fireEvent.click(screen.getByRole("button", { name: /^Public/ }));
    await waitForStep("How should your counter change?");
    expect(
      screen.queryByRole("complementary", { name: noticeName }),
    ).toBeNull();

    await fireEvent.click(
      screen.getByRole("button", { name: /^Increment only/ }),
    );
    await waitForStep("Name your counter");
    expect(
      screen.getByRole("complementary", { name: noticeName }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("complementary", { name: noticeName })
        .querySelector("details")?.open,
    ).toBe(false);
    expect(screen.queryByText("You can always change this later.")).toBeNull();
    expect(
      screen.getByText(/you cannot edit this counter's settings later/),
    ).toBeTruthy();

    respondOnce(201, { id: "guest-counter" });
    const title = screen.getByPlaceholderText("Give it a name...");
    await fireEvent.input(title, { target: { value: "Guest counter" } });
    await fireEvent.submit(title.closest("form") as HTMLFormElement);
    await waitFor(() =>
      expect(mockGoto).toHaveBeenCalledWith("/c/guest-counter"),
    );
    expect(lastRequest().body).toMatchObject({
      title: "Guest counter",
      visibility: "public",
      counterMode: "increment_only",
    });
  });

  it("shows the guest notice for direct counter creation and preserves the sign-in return URL", () => {
    renderPage({
      loggedIn: false,
      preselectedType: "counter",
      search: "?type=counter",
    });
    const notice = screen.getByRole("complementary", {
      name: "Guest counter limits",
    });
    expect(
      within(notice)
        .getByRole("link", { name: "Sign in before creating" })
        .getAttribute("href"),
    ).toBe("/login?redirectTo=%2Fcreate%3Ftype%3Dcounter");
  });

  it("does not show ownerless-counter warnings for signed-in creation", async () => {
    renderPage({ preselectedType: "counter" });
    expect(
      screen.queryByRole("complementary", {
        name: "Guest counter limits",
      }),
    ).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /^Public/ }));
    await waitForStep("How should your counter change?");
    await fireEvent.click(
      screen.getByRole("button", { name: /^Increment only/ }),
    );
    await waitForStep("Name your counter");
    expect(screen.getByText("You can always change this later.")).toBeTruthy();
  });

  it("rejects empty and whitespace-only counter names before sending a request", async () => {
    renderPage({ preselectedType: "counter" });
    await fireEvent.click(screen.getByRole("button", { name: /^Public/ }));
    await waitForStep("How should your counter change?");
    await fireEvent.click(
      screen.getByRole("button", { name: /^Increment only/ }),
    );
    await waitForStep("Name your counter");

    const title = screen.getByPlaceholderText("Give it a name...");
    const form = title.closest("form") as HTMLFormElement;
    for (const value of ["", " ", " \t "]) {
      await fireEvent.input(title, { target: { value } });
      await fireEvent.submit(form);
      expect(screen.getByText("Title is required")).toBeTruthy();
      expect(title.getAttribute("aria-invalid")).toBe("true");
      expect(fetchMock).not.toHaveBeenCalled();
    }

    await fireEvent.input(title, { target: { value: "a".repeat(201) } });
    await fireEvent.submit(form);
    expect(
      screen.getByText("Title must be less than 200 characters"),
    ).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    const description = screen.getByPlaceholderText(
      "Add a description (optional)",
    );
    await fireEvent.input(title, { target: { value: "Coffee" } });
    await fireEvent.input(description, { target: { value: "a".repeat(501) } });
    await fireEvent.submit(form);
    expect(
      screen.getByText("Description must be less than 500 characters"),
    ).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    respondOnce(201, { id: "c-new" });
    await fireEvent.input(description, { target: { value: "" } });
    await fireEvent.input(title, { target: { value: "a".repeat(200) } });
    await fireEvent.submit(form);
    await waitFor(() => expect(mockGoto).toHaveBeenCalledWith("/c/c-new"));
    expect(lastRequest().body.title).toBe("a".repeat(200));
  });

  describe("type step", () => {
    it("shows counter, dashboard and team cards", () => {
      renderPage();

      for (const name of [/^Counter/, /^Dashboard/, /^Team/]) {
        expect(
          (screen.getByRole("button", { name }) as HTMLButtonElement).disabled,
        ).toBe(false);
      }
    });

    it("locks dashboard and team for anonymous users", () => {
      renderPage({ loggedIn: false });

      expect(
        (screen.getByRole("button", { name: /^Counter/ }) as HTMLButtonElement)
          .disabled,
      ).toBe(false);
      for (const name of [/^Dashboard/, /^Team/]) {
        const card = screen.getByRole("button", { name }) as HTMLButtonElement;
        expect(card.disabled).toBe(true);
        expect(card.textContent).toContain("Sign in to unlock");
      }
    });
  });

  describe("owner step", () => {
    it("is skipped when the user has no teams", async () => {
      renderPage();
      expect(screen.queryByRole("progressbar")).toBeNull();

      await fireEvent.click(screen.getByRole("button", { name: /^Counter/ }));

      await waitForStep("Who can access your counter?");
      expect(screen.queryByText(/Who should own/)).toBeNull();
      expect(totalSteps()).toBe(4);
    });

    it("appears with teams and lists them with stats when Team is picked", async () => {
      renderPage({ teams: [alpha] });

      await fireEvent.click(screen.getByRole("button", { name: /^Dashboard/ }));
      await waitForStep("Who should own your dashboard?");
      expect(totalSteps()).toBe(4);
      expect(screen.queryByRole("group", { name: "Choose a team" })).toBeNull();

      await fireEvent.click(screen.getByRole("button", { name: /^Team/ }));

      const list = screen.getByRole("group", { name: "Choose a team" });
      const card = within(list).getByRole("button", { name: /Alpha/ });
      expect(card.textContent).toMatch(/3\s+members/);
      expect(card.textContent).toMatch(/2\s+counters/);
      expect(card.textContent).toMatch(/1\s+dashboard\b/);
      expect(screen.getByText("Who should own your dashboard?")).toBeTruthy();
    });

    it("skips type and owner steps when coming from a team page, then submits teamId", async () => {
      respondOnce(201, { id: "c-new" });
      renderPage({
        teams: [alpha],
        preselectedType: "counter",
        search: `?type=counter&teamId=${alpha.id}`,
      });

      screen.getByRole("heading", {
        name: "Who can access your counter?",
      });
      expect(screen.queryByText(/Who should own/)).toBeNull();
      expect(totalSteps()).toBe(3);

      expect(
        screen.getByRole("button", { name: /^Private/, pressed: true }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: /^Public/, pressed: false }),
      ).toBeTruthy();

      await fireEvent.click(screen.getByRole("button", { name: /^Private/ }));
      await waitForStep("How should your counter change?");
      await fireEvent.click(
        screen.getByRole("button", { name: /^Increment only/ }),
      );
      await waitForStep("Name your counter");
      const titleInput = screen.getByPlaceholderText("Give it a name...");
      await fireEvent.input(titleInput, { target: { value: "Coffee" } });
      await fireEvent.submit(titleInput.closest("form") as HTMLFormElement);

      await waitFor(() => expect(mockGoto).toHaveBeenCalledWith("/c/c-new"));
      expect(lastRequest()).toEqual({
        url: "/api/counters",
        body: expect.objectContaining({
          title: "Coffee",
          visibility: "private",
          teamId: alpha.id,
        }),
      });
    });

    it("skips the owner step for a team dashboard from the team page", () => {
      renderPage({
        teams: [alpha],
        preselectedType: "dashboard",
        search: `?type=dashboard&teamId=${alpha.id}`,
      });

      screen.getByRole("heading", {
        name: "Who can access your dashboard?",
      });
      expect(totalSteps()).toBe(2);
    });

    it("keeps the owner step when ?teamId is not one of the user's teams", () => {
      renderPage({
        teams: [alpha],
        preselectedType: "counter",
        search: "?type=counter&teamId=unknown",
      });

      screen.getByRole("heading", { name: "Who should own your counter?" });
    });

    it("preselects private visibility after picking a team in the owner step", async () => {
      renderPage({ teams: [alpha] });

      await fireEvent.click(screen.getByRole("button", { name: /^Counter/ }));
      await waitForStep("Who should own your counter?");
      await fireEvent.click(screen.getByRole("button", { name: /^Team/ }));
      const list = screen.getByRole("group", { name: "Choose a team" });
      await fireEvent.click(
        within(list).getByRole("button", { name: /Alpha/ }),
      );
      await waitForStep("Who can access your counter?");

      expect(
        screen.getByRole("button", { name: /^Private/, pressed: true }),
      ).toBeTruthy();
    });

    it("keeps no default visibility for personal ownership", async () => {
      renderPage({ teams: [alpha] });

      await fireEvent.click(screen.getByRole("button", { name: /^Counter/ }));
      await waitForStep("Who should own your counter?");
      await fireEvent.click(screen.getByRole("button", { name: /^Me/ }));
      await waitForStep("Who can access your counter?");

      for (const name of [/^Public/, /^Read-only/, /^Private/]) {
        expect(
          screen.getByRole("button", { name, pressed: false }),
        ).toBeTruthy();
      }
    });
  });

  describe("step navigation", () => {
    it("submits dashboard access without showing settings badges", async () => {
      renderPage();
      await fireEvent.click(screen.getByRole("button", { name: /^Dashboard/ }));
      expect(screen.queryByRole("button", { name: /^Read-only/ })).toBeNull();
      await fireEvent.click(screen.getByRole("button", { name: /^Public/ }));
      expect(screen.queryByText("Me")).toBeNull();
      expect(screen.queryByText("Public")).toBeNull();
      await fireEvent.input(screen.getByLabelText("Dashboard name"), {
        target: { value: "Scores" },
      });
      respondOnce(201, { id: "d-new" });
      await fireEvent.click(
        screen.getByRole("button", { name: "Create dashboard" }),
      );
      await waitFor(() => expect(mockGoto).toHaveBeenCalledWith("/d/d-new"));
      expect(lastRequest()).toEqual({
        url: "/api/dashboards",
        body: { title: "Scores", description: "", visibility: "public" },
      });
    });

    it("advances when the preselected owner and mode are chosen", async () => {
      renderPage({ teams: [alpha] });
      expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();

      await fireEvent.click(screen.getByRole("button", { name: /^Counter/ }));
      await waitForStep("Who should own your counter?");
      await fireEvent.click(screen.getByRole("button", { name: /^Me/ }));

      await waitForStep("Who can access your counter?");
      await fireEvent.click(screen.getByRole("button", { name: /^Public/ }));
      await waitForStep("How should your counter change?");
      await fireEvent.click(
        screen.getByRole("button", { name: /^Increment only/ }),
      );
      await waitForStep("Name your counter");
    });

    it("returns to the previous wizard step", async () => {
      renderPage();

      await fireEvent.click(screen.getByRole("button", { name: /^Counter/ }));
      await waitForStep("Who can access your counter?");
      await fireEvent.click(screen.getByRole("button", { name: /^Public/ }));
      await waitForStep("How should your counter change?");
      expect(
        screen
          .getByRole("progressbar", { name: "Creation progress" })
          .getAttribute("aria-valuetext"),
      ).toBe("Step 3 of 4");

      await fireEvent.click(screen.getByRole("button", { name: /^Back$/ }));
      await waitForStep("Who can access your counter?");
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { level: 1 }),
      );
      await fireEvent.click(screen.getByRole("button", { name: "Back" }));
      screen.getByRole("button", { name: /^Counter/, pressed: true });
      screen.getByRole("button", { name: /^Dashboard/, pressed: false });
      screen.getByRole("button", { name: /^Team/, pressed: false });
    });

    it("keeps the draft and submits the updated mode without settings badges", async () => {
      renderPage({
        teams: [alpha],
        preselectedType: "counter",
        search: `?teamId=${alpha.id}`,
      });
      await fireEvent.click(screen.getByRole("button", { name: /^Private/ }));
      await fireEvent.click(screen.getByRole("button", { name: /^Both/ }));
      await fireEvent.input(screen.getByLabelText("Counter name"), {
        target: { value: "Score" },
      });
      await fireEvent.click(screen.getByRole("button", { name: "Back" }));
      await fireEvent.click(
        screen.getByRole("button", { name: /^Decrement only/ }),
      );
      expect(screen.queryByText("Alpha")).toBeNull();
      expect(screen.queryByText("Private")).toBeNull();
      expect(screen.queryByText("Decrement only")).toBeNull();
      expect(screen.getByDisplayValue("Score")).toBeTruthy();
      expect(fetchMock).not.toHaveBeenCalled();
      respondOnce(201, { id: "c-new" });
      await fireEvent.click(
        screen.getByRole("button", { name: "Create counter" }),
      );
      expect(lastRequest().body).toMatchObject({
        teamId: alpha.id,
        visibility: "private",
        counterMode: "decrement_only",
      });
    });
  });

  describe("team branch", () => {
    it("creates the team, offers invites without a way back, and finishes on the team page", async () => {
      renderPage();

      await fireEvent.click(screen.getByRole("button", { name: /^Team/ }));
      await waitForStep("Name your team");
      expect(totalSteps()).toBe(3);

      await createTeam();
      expect(lastRequest()).toEqual({
        url: "/api/teams",
        body: { name: "New Team" },
      });
      expect(screen.queryByRole("button", { name: /^Back$/ })).toBeNull();

      const roleOptions = within(screen.getByLabelText("Role"))
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(roleOptions).toEqual([
        "Viewer",
        "Incrementer",
        "Editor",
        "Admin",
        "Owner",
      ]);

      respondOnce(201, { id: "inv-1" });
      await fireEvent.input(screen.getByLabelText("Username"), {
        target: { value: "bob" },
      });
      await fireEvent.change(screen.getByLabelText("Role"), {
        target: { value: "editor" },
      });
      await fireEvent.click(screen.getByRole("button", { name: "Invite" }));

      const invited = await screen.findByRole("list", {
        name: "Invited members",
      });
      expect(invited.textContent).toContain("bob");
      expect(invited.textContent).toContain("Editor");
      expect(lastRequest()).toEqual({
        url: "/t/team-9/members",
        body: { username: "bob", role: "editor" },
      });

      respondOnce(404, { error: "User not found" });
      await fireEvent.input(screen.getByLabelText("Username"), {
        target: { value: "ghost" },
      });
      await fireEvent.click(screen.getByRole("button", { name: "Invite" }));
      expect((await screen.findByRole("alert")).textContent).toContain(
        "User not found",
      );

      await fireEvent.click(screen.getByRole("button", { name: "Finish" }));
      expect(mockGoto).toHaveBeenCalledWith("/t/team-9/new-team");
    });

    it("shows two steps when preselected and finishes without invites", async () => {
      renderPage({ preselectedType: "team" });

      screen.getByRole("heading", { name: "Name your team" });
      expect(totalSteps()).toBe(2);

      await createTeam("Crew");
      await fireEvent.click(screen.getByRole("button", { name: "Finish" }));

      expect(mockGoto).toHaveBeenCalledWith("/t/team-9/crew");
    });

    it("shows API field errors inline and stays on the name step", async () => {
      renderPage({ preselectedType: "team" });

      respondOnce(400, { errors: { name: ["Name is too long"] } });
      await fireEvent.input(screen.getByLabelText("Team name"), {
        target: { value: "x" },
      });
      await fireEvent.click(
        screen.getByRole("button", { name: "Create team" }),
      );

      expect((await screen.findByRole("alert")).textContent).toContain(
        "Name is too long",
      );
      expect(
        screen.getByLabelText("Team name").getAttribute("aria-invalid"),
      ).toBe("true");
      expect(
        screen.queryByRole("heading", { name: "Invite members" }),
      ).toBeNull();
    });
  });
});
