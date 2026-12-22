import { connection } from "next/server";
import { Suspense } from "react";
import { Game } from "@/components/game";
import { dayKey, topicOfDay } from "@/lib/daily";
import { TOPICS } from "@/lib/topics";

async function Today() {
  await connection(); // The daily level depends on today's date.
  const day = dayKey();
  return (
    <Game
      topics={TOPICS.map(({ id, title, subject }) => ({ id, title, subject }))}
      daily={{ day, topic: topicOfDay(day).title }}
    />
  );
}

export default function Home() {
  return (
    <Suspense>
      <Today />
    </Suspense>
  );
}
