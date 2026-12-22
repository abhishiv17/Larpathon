import { z } from "zod";
import { errorResponse, limit, readBody, sealedField } from "@/lib/server/http";
import { unseal } from "@/lib/server/seal";
import type { SkimResponse } from "@/lib/types";

const Body = z.object({ sealed: sealedField });

export async function POST(req: Request) {
  try {
    limit(req, "light", 200);
    const { sealed } = await readBody(req, Body);
    return Response.json({ quote: unseal(sealed, "question").quote } satisfies SkimResponse);
  } catch (err) {
    return errorResponse(err);
  }
}
