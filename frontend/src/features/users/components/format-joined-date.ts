export type JoinedDate = {
  label: string;
  title: string;
  dateTime?: string;
};

export function formatJoinedDate(createdAt: string): JoinedDate {
  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    const label = createdAt.trim() || "Joined date unavailable";
    return { label, title: label };
  }

  const label = `Joined ${new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)}`;

  const title = new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
  }).format(date);

  return {
    label,
    title,
    dateTime: date.toISOString(),
  };
}
