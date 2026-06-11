import { NextRequest, NextResponse } from "next/server";
import { triageText } from "@/lib/triage";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Missing required field: text (string)" },
        { status: 400 }
      );
    }

    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return NextResponse.json(
        { error: "text must not be empty" },
        { status: 400 }
      );
    }
    if (trimmed.length > 50000) {
      return NextResponse.json(
        { error: "text must be 50,000 characters or fewer" },
        { status: 400 }
      );
    }

    const result = triageText(trimmed);

    return NextResponse.json({
      ...result,
      processed_at: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }
}
