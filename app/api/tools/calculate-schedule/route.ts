import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { total_minutes, desired_ready_time } = await request.json();

    if (!total_minutes || typeof total_minutes !== "number") {
      return NextResponse.json(
        { error: "total_minutes is required and must be a number" },
        { status: 400 }
      );
    }

    // Calculate cooking schedule
    const now = new Date();
    let readyTime: Date;

    if (desired_ready_time) {
      readyTime = new Date(desired_ready_time);
    } else {
      readyTime = new Date(now.getTime() + total_minutes * 60000);
    }

    const startTime = new Date(readyTime.getTime() - total_minutes * 60000);

    // Break down into prep and cook phases
    const prepMinutes = Math.floor(total_minutes * 0.4);
    const cookMinutes = total_minutes - prepMinutes;

    const prepEndTime = new Date(startTime.getTime() + prepMinutes * 60000);

    const schedule = {
      success: true,
      total_minutes,
      start_time: startTime.toISOString(),
      ready_time: readyTime.toISOString(),
      phases: [
        {
          phase: "Preparation",
          duration_minutes: prepMinutes,
          start: startTime.toISOString(),
          end: prepEndTime.toISOString(),
          tasks: [
            "Gather ingredients",
            "Wash and chop vegetables",
            "Prepare spices and seasonings",
            "Preheat oven/pan if needed",
          ],
        },
        {
          phase: "Cooking",
          duration_minutes: cookMinutes,
          start: prepEndTime.toISOString(),
          end: readyTime.toISOString(),
          tasks: [
            "Start cooking main ingredients",
            "Monitor heat and timing",
            "Combine components",
            "Final seasoning and plating",
          ],
        },
      ],
      tips: [
        `Start at ${startTime.toLocaleTimeString()} to be ready by ${readyTime.toLocaleTimeString()}`,
        "Set timers for each phase",
        "Prep ingredients during any waiting time",
      ],
    };

    return NextResponse.json(schedule);
  } catch (error: any) {
    console.error("Schedule calculation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to calculate schedule" },
      { status: 500 }
    );
  }
}
