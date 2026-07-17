import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import {
  buildAssessmentPrompt,
  parseAssessment,
  type AssessmentRequest,
} from "@/lib/domain/rubric";

const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL ?? "gemini-flash-latest";

const SCORE = { type: Type.INTEGER, minimum: 1, maximum: 5 } as const;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    scores: {
      type: Type.OBJECT,
      properties: {
        conceptualClarity: SCORE,
        responsivenessToConfusion: SCORE,
        scaffolding: SCORE,
        precision: SCORE,
        diagnosisOfMistakes: SCORE,
        gapCoverage: SCORE,
      },
      required: [
        "conceptualClarity",
        "responsivenessToConfusion",
        "scaffolding",
        "precision",
        "diagnosisOfMistakes",
        "gapCoverage",
      ],
    },
    summary: { type: Type.STRING },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
    reteach: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "What the teacher should reteach or practice next",
    },
  },
  required: ["scores", "summary", "strengths", "gaps", "reteach"],
};

function parseModelJson(text: string | undefined): unknown {
  if (!text) return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Models occasionally wrap JSON in fences even with responseMimeType set.
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {
        return null;
      }
    }
    const first = trimmed.indexOf("{");
    const last = trimmed.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(trimmed.slice(first, last + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not set. Add it to .env.local." },
      { status: 503 },
    );
  }

  let body: AssessmentRequest;
  try {
    body = (await request.json()) as AssessmentRequest;
  } catch {
    return NextResponse.json(
      { error: "Request body was not valid JSON" },
      { status: 400 },
    );
  }

  if (!Array.isArray(body.transcript) || !body.session) {
    return NextResponse.json({ error: "Malformed request" }, { status: 400 });
  }

  if (body.session.phase !== "wrap_up") {
    return NextResponse.json(
      { error: "Finish every practice problem before requesting feedback." },
      { status: 400 },
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: buildAssessmentPrompt(body),
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const assessment = parseAssessment(parseModelJson(result.text));
    if (!assessment) {
      return NextResponse.json(
        { error: "Model returned an unusable assessment" },
        { status: 502 },
      );
    }
    return NextResponse.json(assessment);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Assessment request failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
