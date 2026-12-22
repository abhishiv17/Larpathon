import { z } from "zod";
import { gradeAnswer } from "@/lib/server/grade";
import { answerField, errorResponse, limit, readBody, sealedField } from "@/lib/server/http";
import { unseal } from "@/lib/server/seal";

export const maxDuration = 60;

const Body = z.object({
  sealed: sealedField,
  answer: answerField,
  stake: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export async function POST(req: Request) {
  try {
    limit(req, "answer", 90);
    const { sealed, answer, stake } = await readBody(req, Body);
    return Response.json(await gradeAnswer(unseal(sealed, "question"), answer, stake, req.signal));
  } catch (err) {
    return errorResponse(err);
  }
}
