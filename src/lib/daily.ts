import { TOPICS, type Topic } from "./topics.ts";

/** The day in India, so the daily level changes at midnight for our players. */
export function dayKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function topicOfDay(day: string): Topic {
  return TOPICS[Math.floor(Date.parse(day) / 86_400_000) % TOPICS.length];
}
