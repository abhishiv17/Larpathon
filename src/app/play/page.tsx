import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Game } from "@/components/game";
import type { Mode } from "@/game/ui-types";
import { dayKey, topicOfDay } from "@/lib/daily";
import { TOPICS } from "@/lib/topics";

export const metadata: Metadata = { title: "Play 9 AM" };

type Search = Promise<{ [key: string]: string | string[] | undefined }>;

function readMode(value: string | string[] | undefined): Mode {
  return value === "night" || value === "daily" ? value : "hour";
}

async function Today({ searchParams }: { searchParams: Search }) {
  await connection(); // The daily level depends on today's date.
  const day = dayKey();
  return (
    <Game
      topics={TOPICS.map(({ id, title, subject }) => ({ id, title, subject }))}
      daily={{ day, topic: topicOfDay(day).title }}
      initialMode={readMode((await searchParams).mode)}
    />
  );
}

export default function PlayPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense>
      <Today searchParams={searchParams} />
    </Suspense>
  );
}
