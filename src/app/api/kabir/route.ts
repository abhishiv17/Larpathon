import { randomInt } from "node:crypto";
import { z } from "zod";
import { errorResponse, limit, readBody } from "@/lib/server/http";
import { seal, unseal } from "@/lib/server/seal";
import type { KabirClaim, KabirResult } from "@/lib/types";

const Body = z.object({ sealed: z.string().min(40).max(20_000), trust: z.boolean().optional() });

/** Without `trust`, Kabir makes a claim. With it, the player has judged the claim. */
export async function POST(req: Request) {
  try {
    limit(req, "light", 200);
    const { sealed, trust } = await readBody(req, Body);
    if (trust === undefined) {
      const key = unseal(sealed, "question");
      const isBluff = key.bluff !== "" && randomInt(2) === 1;
      return Response.json({
        claim: isBluff ? key.bluff : key.idealAnswer,
        sealed: seal({ kind: "claim", truth: key.idealAnswer, isBluff }),
      } satisfies KabirClaim);
    }
    const { truth, isBluff } = unseal(sealed, "claim");
    return Response.json({ correct: trust !== isBluff, wasBluff: isBluff, truth } satisfies KabirResult);
  } catch (err) {
    return errorResponse(err);
  }
}
