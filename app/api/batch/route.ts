import { NextRequest, NextResponse } from "next/server";
import { triageText } from "@/lib/triage";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { texts } = body;

    if (!texts || !Array.isArray(texts)) {
      return NextResponse.json(
        { error: "Missing required field: texts (array of strings)" },
        { status: 400 }
      );
    }
    if (texts.length === 0) {
      return NextResponse.json(
        { error: "texts array must not be empty" },
        { status: 400 }
      );
    }
    if (texts.length > 20) {
      return NextResponse.json(
        { error: "Maximum 20 texts per batch request" },
        { status: 400 }
      );
    }

    const results = texts.map((text: unknown, index: number) => {
      if (typeof text !== "string") {
        return { index, error: `Item at index ${index} must be a string` };
      }
      const trimmed = text.trim();
      if (trimmed.length === 0) {
        return { index, error: `Item at index ${index} is empty` };
      }
      if (trimmed.length > 50000) {
        return { index, error: `Item at index ${index} exceeds 50,000 characters` };
      }
      return { index, ...triageText(trimmed) };
    });

    return NextResponse.json({
      count: results.length,
      results,
      processed_at: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }
}
