import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

    const base64Data = image.split(",")[1] || image;

    const prompt = `Analyze this food/grocery image and detect all food items, ingredients, and packaged products.
For each item detected, provide:
1. name: the food/ingredient name
2. qty_estimate: estimated quantity (e.g., "2 items", "1 bottle", "250g", "1 bunch")
3. confidence: detection confidence from 0.0 to 1.0
4. bbox: bounding box as [x, y, width, height] normalized 0-1
5. packaging_text: any visible text on packaging (brand, product name, etc.)
6. expiry_text_or_unknown: expiry/best-before date if visible, otherwise "unknown"

Return ONLY a valid JSON array of objects with this structure:
[{
  "name": "string",
  "qty_estimate": "string",
  "confidence": number,
  "bbox": [number, number, number, number],
  "packaging_text": "string",
  "expiry_text_or_unknown": "string"
}]

Be thorough and detect all items. If you're uncertain about an item, still include it but with lower confidence.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Data,
        },
      },
    ]);

    const response = await result.response;
    const text = response.text();

    // Extract JSON from markdown code blocks if present
    let jsonText = text;
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonText = jsonMatch[1];
    } else {
      const codeMatch = text.match(/```\s*([\s\S]*?)\s*```/);
      if (codeMatch) {
        jsonText = codeMatch[1];
      }
    }

    const detections = JSON.parse(jsonText.trim());

    return NextResponse.json({ detections });
  } catch (error: any) {
    console.error("Detection error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to detect inventory" },
      { status: 500 }
    );
  }
}
