import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { items } = await request.json();

    if (!items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "items must be an array" },
        { status: 400 }
      );
    }

    // In a real app, this would save to a database or service
    // For now, we'll return a structured response

    const processedItems = items.map((item: any, index: number) => {
      const itemName = typeof item === "string" ? item : item.name || item.item;
      const quantity = typeof item === "string" ? "1" : item.quantity || item.qty || "1";

      return {
        id: `item_${Date.now()}_${index}`,
        name: itemName,
        quantity: quantity,
        added_at: new Date().toISOString(),
        status: "pending",
      };
    });

    return NextResponse.json({
      success: true,
      message: `Added ${processedItems.length} item(s) to shopping list`,
      items: processedItems,
      total_items: processedItems.length,
      list_url: "/shopping-list", // Mock URL for shopping list
    });
  } catch (error: any) {
    console.error("Add to list error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to add items to list" },
      { status: 500 }
    );
  }
}
