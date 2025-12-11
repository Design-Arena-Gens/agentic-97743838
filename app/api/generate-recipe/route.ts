import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { inventory, dietaryPreferences } = await request.json();

    if (!inventory || !Array.isArray(inventory)) {
      return NextResponse.json({ error: "No inventory provided" }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

    const inventoryList = inventory
      .map((item: any) => `${item.name} (${item.qty_estimate})`)
      .join(", ");

    const dietaryNote = dietaryPreferences
      ? `Dietary preferences: ${dietaryPreferences}`
      : "";

    const prompt = `You are a helpful cooking assistant. Based on the available ingredients, create a recipe.

Available ingredients: ${inventoryList}

${dietaryNote}

Provide a recipe in the following JSON format:
{
  "recipe_name": "string",
  "description": "string",
  "prep_time_minutes": number,
  "cook_time_minutes": number,
  "total_time_minutes": number,
  "servings": number,
  "you_have": ["ingredient1", "ingredient2"],
  "you_need": ["ingredient3", "ingredient4"],
  "instructions": ["step1", "step2"],
  "tips": "optional cooking tips"
}

Focus on ingredients the user has. If missing critical ingredients, list them in "you_need". Return ONLY valid JSON.`;

    const result = await model.generateContent(prompt);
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

    const recipe = JSON.parse(jsonText.trim());

    return NextResponse.json({ recipe });
  } catch (error: any) {
    console.error("Recipe generation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate recipe" },
      { status: 500 }
    );
  }
}
