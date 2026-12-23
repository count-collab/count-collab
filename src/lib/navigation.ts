export type Destination = {
  id: "home" | "browse" | "activity" | "me" | "login";
  label: string;
  href: string;
  icon: string;
  /** Paths that belong to this area besides `href`. */
  includes?: string[];
};

const home: Destination = {
  id: "home",
  label: "Home",
  href: "/home",
  icon: "home-outline",
};
const browse: Destination = {
  id: "browse",
  label: "Browse",
  href: "/browse",
  icon: "compass-outline",
};
const activity: Destination = {
  id: "activity",
  label: "Activity",
  href: "/activity",
  icon: "notifications-outline",
};
const me: Destination = {
  id: "me",
  label: "Me",
  href: "/me",
  icon: "person-outline",
  includes: ["/settings", "/admin"],
};
const login: Destination = {
  id: "login",
  label: "Sign in",
  href: "/login",
  icon: "log-in-outline",
};

/** Main areas, split around the Create button. */
export function mainDestinations(isSignedIn: boolean): {
  before: Destination[];
  after: Destination[];
} {
  return {
    before: [home, browse],
    after: isSignedIn ? [activity, me] : [login],
  };
}

export function isCurrentDestination(
  destination: Destination,
  pathname: string,
): boolean {
  return [destination.href, ...(destination.includes ?? [])].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function formatBadge(count: number): string {
  return count > 9 ? "9+" : String(count);
}

/** Accessible name for a destination; starts with the visible label. */
export function destinationLabel(
  destination: Destination,
  invitationCount: number,
): string | undefined {
  if (destination.id !== "activity" || invitationCount === 0) return undefined;
  const noun = invitationCount === 1 ? "invitation" : "invitations";
  return `${destination.label}, ${invitationCount} pending ${noun}`;
}
