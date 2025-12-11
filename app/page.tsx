"use client";

import { useState, useRef } from "react";

interface Detection {
  name: string;
  qty_estimate: string;
  confidence: number;
  bbox: [number, number, number, number];
  packaging_text: string;
  expiry_text_or_unknown: string;
  id?: string;
}

interface Recipe {
  recipe_name: string;
  description: string;
  prep_time_minutes: number;
  cook_time_minutes: number;
  total_time_minutes: number;
  servings: number;
  you_have: string[];
  you_need: string[];
  instructions: string[];
  tips?: string;
}

interface YouTubeVideo {
  id: string;
  title: string;
  url: string;
  channel: string;
  duration: string;
  views: string;
  thumbnail: string;
}

interface Schedule {
  success: boolean;
  total_minutes: number;
  start_time: string;
  ready_time: string;
  phases: Array<{
    phase: string;
    duration_minutes: number;
    start: string;
    end: string;
    tasks: string[];
  }>;
  tips: string[];
}

export default function Home() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [inventory, setInventory] = useState<Detection[]>([]);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dietaryPreferences, setDietaryPreferences] = useState("");
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [youtubeVideos, setYoutubeVideos] = useState<YouTubeVideo[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [shoppingList, setShoppingList] = useState<any[]>([]);
  const [showVideos, setShowVideos] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showShoppingList, setShowShoppingList] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const imageData = event.target?.result as string;
      setUploadedImage(imageData);
      await detectInventory(imageData);
    };
    reader.readAsDataURL(file);
  };

  const captureFromCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      setError("Camera access denied");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(video, 0, 0);
      const imageData = canvas.toDataURL("image/jpeg");
      setUploadedImage(imageData);

      // Stop camera
      const stream = video.srcObject as MediaStream;
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;

      detectInventory(imageData);
    }
  };

  const detectInventory = async (imageData: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/detect-inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData }),
      });

      if (!response.ok) {
        throw new Error("Failed to detect inventory");
      }

      const data = await response.json();
      const detectionsWithIds = data.detections.map((d: Detection, i: number) => ({
        ...d,
        id: `det_${Date.now()}_${i}`,
      }));
      setInventory(detectionsWithIds);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateRecipe = async () => {
    if (inventory.length === 0) {
      setError("No inventory to generate recipe from");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/generate-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventory,
          dietaryPreferences: dietaryPreferences || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate recipe");
      }

      const data = await response.json();
      setRecipe(data.recipe);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const searchYouTube = async () => {
    if (!recipe) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/tools/search-youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: recipe.recipe_name }),
      });

      if (!response.ok) {
        throw new Error("Failed to search YouTube");
      }

      const data = await response.json();
      setYoutubeVideos(data.results);
      setShowVideos(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateSchedule = async () => {
    if (!recipe) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/tools/calculate-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ total_minutes: recipe.total_time_minutes }),
      });

      if (!response.ok) {
        throw new Error("Failed to calculate schedule");
      }

      const data = await response.json();
      setSchedule(data);
      setShowSchedule(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addMissingItems = async () => {
    if (!recipe || recipe.you_need.length === 0) {
      setError("No missing items to add");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/tools/add-to-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: recipe.you_need }),
      });

      if (!response.ok) {
        throw new Error("Failed to add items to list");
      }

      const data = await response.json();
      setShoppingList(data.items);
      setShowShoppingList(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateInventoryItem = (id: string, field: string, value: any) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
    setEditingItem(null);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      <header className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          🍳 Chef Gemini
        </h1>
        <p className="text-gray-600">
          AI-powered cooking assistant - Scan ingredients, get recipes, plan your cooking
        </p>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Image Upload Section */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-2xl font-semibold mb-4">📸 Capture Ingredients</h2>
        <div className="flex flex-col md:flex-row gap-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition"
          >
            Upload Image
          </button>
          <button
            onClick={captureFromCamera}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg transition"
          >
            Use Camera
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>

        {/* Camera View */}
        <div className="mt-4">
          <video
            ref={videoRef}
            className="w-full max-w-md mx-auto rounded-lg"
            style={{ display: videoRef.current?.srcObject ? "block" : "none" }}
          />
          {videoRef.current?.srcObject && (
            <button
              onClick={capturePhoto}
              className="mt-4 w-full max-w-md mx-auto block bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-6 rounded-lg transition"
            >
              Capture Photo
            </button>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Uploaded Image Preview */}
        {uploadedImage && (
          <div className="mt-6 relative">
            <img
              src={uploadedImage}
              alt="Uploaded"
              className="w-full max-w-2xl mx-auto rounded-lg shadow-lg"
            />
            {inventory.length > 0 && (
              <svg
                className="absolute top-0 left-0 w-full h-full pointer-events-none"
                style={{ maxWidth: "896px", margin: "0 auto" }}
              >
                {inventory.map((item) => {
                  const [x, y, width, height] = item.bbox;
                  return (
                    <rect
                      key={item.id}
                      x={`${x * 100}%`}
                      y={`${y * 100}%`}
                      width={`${width * 100}%`}
                      height={`${height * 100}%`}
                      fill="none"
                      stroke={item.confidence < 0.7 ? "#FFA500" : "#00FF00"}
                      strokeWidth="2"
                      className="pointer-events-none"
                    />
                  );
                })}
              </svg>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Processing...</p>
        </div>
      )}

      {/* Inventory Cards */}
      {inventory.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">🥘 Detected Inventory</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inventory.map((item) => (
              <div
                key={item.id}
                className={`border-2 rounded-lg p-4 ${
                  item.confidence < 0.7
                    ? "border-orange-300 bg-orange-50"
                    : "border-green-200 bg-green-50"
                }`}
              >
                {editingItem === item.id ? (
                  <div>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        updateInventoryItem(item.id!, "name", e.target.value)
                      }
                      className="w-full mb-2 px-2 py-1 border rounded"
                    />
                    <input
                      type="text"
                      value={item.qty_estimate}
                      onChange={(e) =>
                        updateInventoryItem(item.id!, "qty_estimate", e.target.value)
                      }
                      className="w-full mb-2 px-2 py-1 border rounded"
                    />
                    <button
                      onClick={() => setEditingItem(null)}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-lg">{item.name}</h3>
                      {item.confidence < 0.7 && (
                        <button
                          onClick={() => setEditingItem(item.id!)}
                          className="text-xs text-orange-600 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-1">
                      Qty: {item.qty_estimate}
                    </p>
                    <p className="text-sm text-gray-600 mb-1">
                      Confidence:{" "}
                      <span
                        className={
                          item.confidence < 0.7
                            ? "text-orange-600 font-medium"
                            : "text-green-600 font-medium"
                        }
                      >
                        {(item.confidence * 100).toFixed(0)}%
                      </span>
                    </p>
                    {item.packaging_text && (
                      <p className="text-xs text-gray-500 mb-1 italic">
                        📦 {item.packaging_text}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      {item.expiry_text_or_unknown !== "unknown" ? (
                        <span className="text-red-600 font-medium">
                          ⏰ Exp: {item.expiry_text_or_unknown}
                        </span>
                      ) : (
                        <span>⏰ Expiry: Unknown</span>
                      )}
                    </p>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Generate Recipe Section */}
          <div className="mt-6 pt-6 border-t">
            <h3 className="text-lg font-semibold mb-3">Generate Recipe</h3>
            <input
              type="text"
              placeholder="Dietary preferences (optional, e.g., vegetarian, gluten-free)"
              value={dietaryPreferences}
              onChange={(e) => setDietaryPreferences(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3"
            />
            <button
              onClick={generateRecipe}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-6 rounded-lg transition disabled:opacity-50"
            >
              Generate Recipe
            </button>
          </div>
        </div>
      )}

      {/* Recipe Card */}
      {recipe && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-2">{recipe.recipe_name}</h2>
          <p className="text-gray-600 mb-4">{recipe.description}</p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-3 rounded-lg">
              <p className="text-sm text-gray-600">Prep Time</p>
              <p className="text-xl font-semibold">{recipe.prep_time_minutes}m</p>
            </div>
            <div className="bg-orange-50 p-3 rounded-lg">
              <p className="text-sm text-gray-600">Cook Time</p>
              <p className="text-xl font-semibold">{recipe.cook_time_minutes}m</p>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <p className="text-sm text-gray-600">Total Time</p>
              <p className="text-xl font-semibold">{recipe.total_time_minutes}m</p>
            </div>
            <div className="bg-purple-50 p-3 rounded-lg">
              <p className="text-sm text-gray-600">Servings</p>
              <p className="text-xl font-semibold">{recipe.servings}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="font-semibold text-lg mb-2 text-green-700">
                ✅ You Have
              </h3>
              <ul className="list-disc list-inside space-y-1">
                {recipe.you_have.map((item, i) => (
                  <li key={i} className="text-gray-700">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2 text-orange-700">
                🛒 You Need
              </h3>
              {recipe.you_need.length > 0 ? (
                <ul className="list-disc list-inside space-y-1">
                  {recipe.you_need.map((item, i) => (
                    <li key={i} className="text-gray-700">
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic">
                  You have everything you need!
                </p>
              )}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-2">📝 Instructions</h3>
            <ol className="list-decimal list-inside space-y-2">
              {recipe.instructions.map((step, i) => (
                <li key={i} className="text-gray-700">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {recipe.tips && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-lg mb-1">💡 Tips</h3>
              <p className="text-gray-700">{recipe.tips}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={searchYouTube}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-6 rounded-lg transition disabled:opacity-50"
            >
              📺 Find Video
            </button>
            <button
              onClick={calculateSchedule}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition disabled:opacity-50"
            >
              ⏰ Plan Cooking Time
            </button>
            <button
              onClick={addMissingItems}
              disabled={loading || recipe.you_need.length === 0}
              className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg transition disabled:opacity-50"
            >
              ➕ Add Missing Items
            </button>
          </div>
        </div>
      )}

      {/* YouTube Videos */}
      {showVideos && youtubeVideos.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">📺 Video Tutorials</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {youtubeVideos.map((video) => (
              <a
                key={video.id}
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="border rounded-lg overflow-hidden hover:shadow-lg transition"
              >
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-full h-40 object-cover"
                />
                <div className="p-3">
                  <h3 className="font-semibold text-sm mb-1 line-clamp-2">
                    {video.title}
                  </h3>
                  <p className="text-xs text-gray-600">{video.channel}</p>
                  <div className="flex justify-between text-xs text-gray-500 mt-2">
                    <span>{video.duration}</span>
                    <span>{video.views}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Cooking Schedule */}
      {showSchedule && schedule && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">⏰ Cooking Schedule</h2>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="font-medium">
              Start: {new Date(schedule.start_time).toLocaleTimeString()}
            </p>
            <p className="font-medium">
              Ready: {new Date(schedule.ready_time).toLocaleTimeString()}
            </p>
            <p className="text-sm text-gray-600 mt-2">
              Total time: {schedule.total_minutes} minutes
            </p>
          </div>

          {schedule.phases.map((phase, i) => (
            <div key={i} className="mb-4 border-l-4 border-purple-500 pl-4">
              <h3 className="font-semibold text-lg">{phase.phase}</h3>
              <p className="text-sm text-gray-600 mb-2">
                {phase.duration_minutes} minutes •{" "}
                {new Date(phase.start).toLocaleTimeString()} -{" "}
                {new Date(phase.end).toLocaleTimeString()}
              </p>
              <ul className="list-disc list-inside space-y-1">
                {phase.tasks.map((task, j) => (
                  <li key={j} className="text-gray-700 text-sm">
                    {task}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
            <h3 className="font-semibold mb-2">💡 Tips</h3>
            <ul className="space-y-1">
              {schedule.tips.map((tip, i) => (
                <li key={i} className="text-sm text-gray-700">
                  • {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Shopping List */}
      {showShoppingList && shoppingList.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">🛒 Shopping List</h2>
          <p className="text-green-600 font-medium mb-4">
            ✓ Added {shoppingList.length} item(s) to your shopping list
          </p>
          <ul className="space-y-2">
            {shoppingList.map((item) => (
              <li
                key={item.id}
                className="flex justify-between items-center border-b pb-2"
              >
                <span className="font-medium">{item.name}</span>
                <span className="text-sm text-gray-600">Qty: {item.quantity}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
