import type { ChatMessage } from "../types";

export type MessageGroup = {
  label: string;
  messages: ChatMessage[];
};

// Formatters are expensive to create, so they are built once.
const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const shortDateWithYear = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const dayLabelDate = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
});

/** Checks whether two dates fall on the same local calendar day; returns true or false. */
const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** Returns "Today", "Yesterday", or null when the date is older. */
function relativeDay(date: Date, now: Date): "Today" | "Yesterday" | null {
  if (isSameDay(date, now)) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return isSameDay(date, yesterday) ? "Yesterday" : null;
}

/** Formats a message time in the user's locale; returns the localized time string. */
export const formatMessageTime = (iso: string) =>
  timeFormat.format(new Date(iso));

/**
 * Timestamp on a sidebar row: the time if it was today, "Yesterday",
 * otherwise a short date ("Nov 3", plus the year when it is not this year).
 * Returns the formatted timestamp string.
 */
export function formatConversationTimestamp(iso: string, now = new Date()) {
  const date = new Date(iso);
  const day = relativeDay(date, now);

  if (day === "Today") return timeFormat.format(date);
  if (day) return day;

  const sameYear = date.getFullYear() === now.getFullYear();
  return (sameYear ? shortDate : shortDateWithYear).format(date);
}

/** Formats a thread day separator; returns "Today", "Yesterday", or a localized date. */
export function formatDayLabel(iso: string, now = new Date()) {
  const date = new Date(iso);
  return relativeDay(date, now) ?? dayLabelDate.format(date);
}

/**
 * Groups messages that were sent on the same day under one label.
 * The input must be ordered oldest -> newest (a new group starts whenever the day changes).
 * Returns the grouped messages with their day labels.
 */
export function groupMessagesByDay(
  messages: readonly ChatMessage[],
  now = new Date(),
): MessageGroup[] {
  const groups: MessageGroup[] = [];
  let previousDate: Date | null = null;

  for (const message of messages) {
    const date = new Date(message.sentAt);

    if (previousDate && isSameDay(previousDate, date)) {
      groups[groups.length - 1].messages.push(message);
    } else {
      groups.push({
        label: formatDayLabel(message.sentAt, now),
        messages: [message],
      });
    }
    previousDate = date;
  }

  return groups;
}
