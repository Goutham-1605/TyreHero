"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { io } from "socket.io-client";


function ActiveJobContent() {
  const searchParams = useSearchParams();
  const sosId = searchParams.get("sosId");
  const router = useRouter();

  const [sos, setSos] = useState(null);
  const [status, setStatus] = useState("ACCEPTED");
  const [sending, setSending] = useState(false);
  const socketRef = useRef(null);
  const locationIntervalRef = useRef(null);

  useEffect(() => {
    if (!sosId) return;
    fetchSos();
    connectSocket();
    return () => {
      if (locationIntervalRef.current) {
        clearInterval(locationIntervalRef.current);
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [sosId]);

  const fetchSos = async () => {
    try {
      const res = await api.get(`/api/sos/${sosId}`);
      setSos(res.data);
      setStatus(res.data.status);
    } catch (err) {
      console.error("Failed to fetch SOS", err);
    }
  };

  const connectSocket = () => {
    const socket = io(process.env.NEXT_PUBLIC_BACKEND_URL);
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_sos_room", sosId);
      console.log("Mechanic joined SOS room");
    });
  };

  const startSendingLocation = () => {
    setSending(true);

    locationIntervalRef.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;

          if (socketRef.current) {
            socketRef.current.emit("mechanic_location", {
              sosId,
              lat: latitude,
              lng: longitude,
            });
            console.log(`Sent location: ${latitude}, ${longitude}`);
          }
        },
        (err) => console.error("Location error", err)
      );
    }, 3000);
  };

  const stopSendingLocation = () => {
    setSending(false);
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
    }
  };

  const updateStatus = async (newStatus) => {
    try {
      await api.patch(`/api/sos/${sosId}/status`, { status: newStatus });
      setStatus(newStatus);

      if (newStatus === "EN_ROUTE") {
        startSendingLocation();
      }
      if (newStatus === "ARRIVED") {
        stopSendingLocation();
      }
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to update status");
    }
  };

  const generateBill = async () => {
    try {
      const res = await api.post(`/api/billing/${sosId}`);
      alert(`Bill generated! Total: ₹${res.data.billing.total}`);
      router.push("/mechanic");
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to generate bill");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <button
          onClick={() => router.push("/mechanic")}
          className="text-gray-500 hover:text-gray-700 text-sm"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-red-500">🔧 Active Job</h1>
        <div></div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-1">Current Status</h3>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${
              status === "ACCEPTED"
                ? "bg-blue-100 text-blue-700"
                : status === "EN_ROUTE"
                ? "bg-yellow-100 text-yellow-700"
                : status === "ARRIVED"
                ? "bg-purple-100 text-purple-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {status}
          </span>
        </div>

        {sos && (
          <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
            <h3 className="font-semibold text-gray-800 mb-2">
              👤 Customer Details
            </h3>
            <p className="text-gray-600 text-sm">Name: {sos.userId?.name}</p>
            <p className="text-gray-600 text-sm">Phone: {sos.userId?.phone}</p>
            <p className="text-gray-600 text-sm">Issue: {sos.issueType}</p>
            {sos.description && (
              <p className="text-gray-600 text-sm">
                Note: {sos.description}
              </p>
            )}
          </div>
        )}

        {sending && (
          <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-6 text-sm font-medium">
            📍 Sending your location to customer every 3 seconds...
          </div>
        )}

        <div className="space-y-3">
          {status === "ACCEPTED" && (
            <button
              onClick={() => updateStatus("EN_ROUTE")}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-4 rounded-xl transition"
            >
              🚗 Start Journey — I'm on the way!
            </button>
          )}

          {status === "EN_ROUTE" && (
            <button
              onClick={() => updateStatus("ARRIVED")}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white font-semibold py-4 rounded-xl transition"
            >
              📍 I've Arrived!
            </button>
          )}

          {status === "ARRIVED" && (
            <button
              onClick={() => updateStatus("COMPLETED")}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-4 rounded-xl transition"
            >
              ✅ Repair Completed!
            </button>
          )}

          {status === "COMPLETED" && (
            <button
              onClick={generateBill}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-4 rounded-xl transition"
            >
              💰 Generate Bill
            </button>
          )}
        </div>

        <div className="mt-6 bg-gray-100 rounded-xl p-4">
          <h3 className="font-semibold text-gray-700 mb-2">📋 Instructions</h3>
          {status === "ACCEPTED" && (
            <p className="text-gray-600 text-sm">
              Press "Start Journey" when you begin travelling to the customer.
              Your live location will be shared with them.
            </p>
          )}
          {status === "EN_ROUTE" && (
            <p className="text-gray-600 text-sm">
              Your location is being shared with the customer. Press "I've
              Arrived" when you reach them.
            </p>
          )}
          {status === "ARRIVED" && (
            <p className="text-gray-600 text-sm">
              Complete the repair and press "Repair Completed" when done.
            </p>
          )}
          {status === "COMPLETED" && (
            <p className="text-gray-600 text-sm">
              Press "Generate Bill" to calculate and send the bill to the
              customer.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}


function ActiveJobSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-gray-500 text-sm">Loading active job...</div>
    </div>
  );
}


export default function MechanicActivePage() {
  return (
    <Suspense fallback={<ActiveJobSkeleton />}>
      <ActiveJobContent />
    </Suspense>
  );
}