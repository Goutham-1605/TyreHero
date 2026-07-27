"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [issueType, setIssueType] = useState("PUNCTURE");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSOS = async () => {
    setLoading(true);
    setError("");

    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        

        try {
          const res = await api.post("/api/sos", {
            lat: latitude,
            lng: longitude,
            issueType,
            description
          });

         
          router.push(`/tracking?sosId=${res.data.sos._id}`);
        } catch (err) {
          setError(err?.response?.data?.message || "Failed to create SOS. Try again.");
          setLoading(false);
        }
      },
      (err) => {
        setError("Location access denied. Please enable location and try again.");
        setLoading(false);
      }
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">

      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-red-500">🔧 TyreHero</h1>
        <div className="flex items-center gap-4">
          <span className="text-gray-600 text-sm">Hi, {user?.name}</span>
          <button
            onClick={() => router.push("/history")}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            History
          </button>
          <button
            onClick={logout}
            className="text-sm text-red-500 hover:text-red-700"
          >
            Logout
          </button>
        </div>
      </div>

      
      <div className="max-w-md mx-auto px-6 py-12">

        
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-gray-800">Need Help?</h2>
          <p className="text-gray-500 mt-2">
            Press SOS to find nearby mechanics instantly
          </p>
        </div>

        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            What's the issue?
          </label>
          <div className="grid grid-cols-3 gap-3">
            {["PUNCTURE", "PETROL", "BOTH"].map((type) => (
              <button
                key={type}
                onClick={() => setIssueType(type)}
                className={`py-3 rounded-xl text-sm font-medium border-2 transition ${
                  issueType === type
                    ? "border-red-500 bg-red-50 text-red-600"
                    : "border-gray-200 bg-white text-gray-600"
                }`}
              >
                {type === "PUNCTURE" && "🔧 Puncture"}
                {type === "PETROL" && "⛽ Petrol"}
                {type === "BOTH" && "🚨 Both"}
              </button>
            ))}
          </div>
        </div>

        
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Additional details (optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Front tyre punctured near main road..."
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
          />
        </div>

        
        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm font-medium">
            ⚠️ {error}
          </div>
        )}

        
        <button
          onClick={handleSOS}
          disabled={loading}
          className="w-full bg-red-500 hover:bg-red-600 active:scale-95 text-white text-2xl font-bold py-6 rounded-2xl shadow-lg transition disabled:opacity-50"
        >
          {loading ? "🔍 Finding mechanics..." : "🆘 SOS"}
        </button>

        <p className="text-center text-gray-400 text-xs mt-4">
          Your location will be shared with nearby mechanics
        </p>

      </div>
    </div>
  );
}