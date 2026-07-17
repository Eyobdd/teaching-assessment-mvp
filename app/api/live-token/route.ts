import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const LIVE_MODEL =
  process.env.GEMINI_LIVE_MODEL ?? "gemini-3.1-flash-live-preview";

export async function POST() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not set. Add it to .env.local." },
      { status: 503 },
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1alpha" },
    });
    const now = Date.now();
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(now + 30 * 60_000).toISOString(),
        newSessionExpireTime: new Date(now + 2 * 60_000).toISOString(),
      },
    });

    return NextResponse.json({ token: token.name, model: LIVE_MODEL });
  } catch (error) {
    console.error("Could not create Gemini Live token", error);
    return NextResponse.json(
      {
        error:
          "Gemini rejected the session setup. Check that your API key has Live API access, then retry.",
      },
      { status: 502 },
    );
  }
}
