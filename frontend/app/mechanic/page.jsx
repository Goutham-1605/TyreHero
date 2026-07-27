"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { io } from "socket.io-client";

export default function MechanicDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [jobs, setJobs] = useState([]);
  const [incomingSos, setIncomingSos] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const socketRef = useRef(null);

  
  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await api.get("/api/sos/mechanic/jobs");
      setJobs(res.data.jobs);
    } catch (err) {
      console.error("Failed to fetch jobs", err);
    }
  };

  
  useEffect(() => {
  const socket = io(process.env.NEXT_PUBLIC_BACKEND_URL);
  socketRef.current = socket;

  socket.on("connect", async () => {
    console.log("Mechanic connected to socket");

    
    try {
      const res = await api.get("/api/shops/myshop");
      const shopId = res.data._id;
      socket.emit("join_shop_room", shopId);
      console.log(`Joined shop room: shop:${shopId}`);
    } catch (err) {
      console.error("Failed to join shop room", err);
    }
  });

  socket.on("NEARBY_SOS", (data) => {
    console.log("Incoming SOS:", data);
    setIncomingSos(data.sos);
  });

  return () => {
    socket.disconnect();
  };
}, []);

  const acceptSos = async (sosId) => {
    setLoading(true);
    try {
      await api.patch(`/api/sos/${sosId}/accept`);
      setIncomingSos(null);
      router.push(`/mechanic/active?sosId=${sosId}`);
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to accept SOS");
      setLoading(false);
    }
  };

  const rejectSos = () => {
    setIncomingSos(null);
  };

  const toggleAvailability = async () => {
    try {
      await api.patch("/api/shops/availability", {
        isAvailable: !isAvailable
      });
      setIsAvailable(!isAvailable);
    } catch (err) {
      console.error("Failed to update availability", err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

      
      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-red-500">🔧 TyreHero</h1>
        <div className="flex items-center gap-4">
          <span className="text-gray-600 text-sm">Hi, {user?.name}</span>
          <button
            onClick={logout}
            className="text-sm text-red-500 hover:text-red-700"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6">

        
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex justify-between items-center">
          <div>
            <h3 className="font-semibold text-gray-800">Availability</h3>
            <p className="text-sm text-gray-500">
              {isAvailable ? "You are visible to users" : "You are hidden from users"}
            </p>
          </div>
          <button
            onClick={toggleAvailability}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              isAvailable
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {isAvailable ? "🟢 Online" : "🔴 Offline"}
          </button>
        </div>

        
        {incomingSos && (
          <div className="bg-red-50 border-2 border-red-400 rounded-xl p-4 mb-6 animate-pulse">
            <h3 className="font-bold text-red-600 text-lg mb-2">
              🚨 New SOS Request!
            </h3>
            <p className="text-gray-700 text-sm mb-1">
              Issue: <span className="font-medium">{incomingSos.issueType}</span>
            </p>
            {incomingSos.description && (
              <p className="text-gray-700 text-sm mb-3">
                Note: {incomingSos.description}
              </p>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => acceptSos(incomingSos._id)}
                disabled={loading}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
              >
                {loading ? "Accepting..." : "✅ Accept"}
              </button>
              <button
                onClick={rejectSos}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 rounded-lg transition"
              >
                ❌ Reject
              </button>
            </div>
          </div>
        )}

        
        <h3 className="font-semibold text-gray-800 mb-3">Active Jobs</h3>
        {jobs.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <p className="text-4xl mb-3">🔧</p>
            <p className="text-gray-500">No active jobs right now</p>
            <p className="text-gray-400 text-sm mt-1">
              Incoming SOS requests will appear above
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <div
                key={job._id}
                onClick={() => router.push(`/mechanic/active?sosId=${job._id}`)}
                className="bg-white rounded-xl shadow-sm p-4 cursor-pointer hover:shadow-md transition"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-800">{job.issueType}</p>
                    <p className="text-sm text-gray-500">
                      {job.userId?.name} • {job.userId?.phone}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    job.status === "ACCEPTED" ? "bg-blue-100 text-blue-700" :
                    job.status === "EN_ROUTE" ? "bg-yellow-100 text-yellow-700" :
                    "bg-purple-100 text-purple-700"
                  }`}>
                    {job.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}