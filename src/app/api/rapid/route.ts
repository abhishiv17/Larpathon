import { randomInt } from "node:crypto";
import { z } from "zod";
import { errorResponse, limit, readBody, sealedField } from "@/lib/server/http";
import { seal, unseal } from "@/lib/server/seal";
import type { RapidCard, RapidDeck } from "@/lib/types";

const Body = z.object({ sealed: z.array(sealedField).min(1).max(6) });
const MAX_CARDS = 8;

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Meera's cards: the right answer and the checked bluff for each page, shuffled.
 * No AI call. Which is which stays sealed until /api/kabir judges the player's pick.
 */
export async function POST(req: Request) {
  try {
    limit(req, "light", 200);
    const { sealed } = await readBody(req, Body);
    const cards = sealed.flatMap((token): RapidCard[] => {
      const { prompt, idealAnswer, bluff } = unseal(token, "question");
      const card = (claim: string, isBluff: boolean) => ({ prompt, claim, sealed: seal({ kind: "claim", truth: idealAnswer, isBluff }) });
      return bluff ? [card(idealAnswer, false), card(bluff, true)] : [card(idealAnswer, false)];
    });
    return Response.json({ cards: shuffle(cards).slice(0, MAX_CARDS) } satisfies RapidDeck);
  } catch (err) {
    return errorResponse(err);
  }
}
