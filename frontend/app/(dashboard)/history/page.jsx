"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function HistoryPage() {
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await api.get("/api/sos/history");
      setRequests(res.data.requests);
    } catch (err) {
      console.error("Failed to fetch history", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "COMPLETED":
      case "BILLED": return "bg-green-100 text-green-700";
      case "CANCELLED": return "bg-red-100 text-red-700";
      case "PENDING": return "bg-yellow-100 text-yellow-700";
      default: return "bg-blue-100 text-blue-700";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading history...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      
      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <button
          onClick={() => router.push("/")}
          className="text-gray-500 hover:text-gray-700 text-sm"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-red-500">📋 SOS History</h1>
        <div></div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6">
        {requests.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-gray-500">No SOS requests yet</p>
            <p className="text-gray-400 text-sm mt-1">
              Your past requests will appear here
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req._id}
                onClick={() => req.billing && router.push(`/billing/${req._id}`)}
                className="bg-white rounded-xl shadow-sm p-4 cursor-pointer hover:shadow-md transition"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium text-gray-800">{req.issueType}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(req.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(req.status)}`}>
                    {req.status}
                  </span>
                </div>

                {req.shopId && (
                  <p className="text-gray-500 text-sm">
                    🔧 {req.shopId.name}
                  </p>
                )}

                {req.billing && (
                  <p className="text-red-500 text-sm font-medium mt-1">
                    💰 ₹{req.billing.total} {req.billing.isPaid ? "✅ Paid" : "⏳ Pending"}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}