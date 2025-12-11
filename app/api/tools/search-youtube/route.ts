import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    if (!query) {
      return NextResponse.json({ error: "No query provided" }, { status: 400 });
    }

    // Simulate YouTube search - in production, use YouTube Data API
    const encodedQuery = encodeURIComponent(query);
    const searchUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;

    // Mock response with realistic data
    const videos = [
      {
        id: `vid_${Date.now()}_1`,
        title: `How to Make ${query}`,
        url: `${searchUrl}`,
        channel: "Chef's Kitchen",
        duration: "12:34",
        views: "1.2M views",
        thumbnail: `https://via.placeholder.com/320x180/FF6B6B/ffffff?text=${encodeURIComponent(query)}`,
      },
      {
        id: `vid_${Date.now()}_2`,
        title: `${query} - Easy Recipe Tutorial`,
        url: `${searchUrl}`,
        channel: "Cooking Academy",
        duration: "8:45",
        views: "850K views",
        thumbnail: `https://via.placeholder.com/320x180/4ECDC4/ffffff?text=${encodeURIComponent(query)}`,
      },
      {
        id: `vid_${Date.now()}_3`,
        title: `Professional ${query} Recipe`,
        url: `${searchUrl}`,
        channel: "MasterChef",
        duration: "15:20",
        views: "2.5M views",
        thumbnail: `https://via.placeholder.com/320x180/95E1D3/ffffff?text=${encodeURIComponent(query)}`,
      },
    ];

    return NextResponse.json({
      success: true,
      query,
      results: videos,
      total: videos.length,
    });
  } catch (error: any) {
    console.error("YouTube search error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to search YouTube" },
      { status: 500 }
    );
  }
}
