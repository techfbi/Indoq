/*
  The dashboard greeting. Uses the visitor's own clock, so someone
  signing in at night is not told good morning. A brand new account is
  welcomed instead of being told "welcome back".
*/
const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

// An account counts as new for its first day
export const isNewAccount = (createdAt: string | undefined, now: Date): boolean => {
  if (!createdAt) return false;
  const created = new Date(createdAt).getTime();
  return Number.isFinite(created) && now.getTime() - created < NEW_ACCOUNT_MS;
};

const timeOfDayGreeting = (hour: number): string => {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Working late";
};

export interface Greeting {
  title: string;
  subtitle: string;
}

export const buildGreeting = ({
  firstName,
  hour,
  isNew,
  workspaceCount,
}: {
  firstName?: string;
  hour: number;
  isNew: boolean;
  workspaceCount: number;
}): Greeting => {
  if (isNew) {
    return {
      title: firstName ? `Welcome to Indoq, ${firstName}` : "Welcome to Indoq",
      subtitle:
        workspaceCount === 0
          ? "Create your first workspace, add a document, and ask it anything."
          : "Open your workspace and ask your documents anything.",
    };
  }

  const greeting = timeOfDayGreeting(hour);
  // "Working late" reads as a question, the others as a greeting
  const late = greeting === "Working late";
  const title = firstName
    ? `${greeting}, ${firstName}${late ? "?" : ""}`
    : `${greeting}${late ? "?" : ""}`;

  return {
    title,
    subtitle:
      workspaceCount === 0
        ? "Start a workspace and add a document to get going."
        : "Pick a workspace to keep going, or start a new one.",
  };
};

// "Monday, 30 November" in the visitor's language
export const formatToday = (now: Date): string =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
