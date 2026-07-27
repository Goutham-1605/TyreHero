"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { io } from "socket.io-client";

export default function TrackingPage() {
  const searchParams = useSearchParams();
  const sosId = searchParams.get("sosId");
  const router = useRouter();

  const [sos, setSos] = useState(null);
  const [status, setStatus] = useState("PENDING");
  const [mechanic, setMechanic] = useState(null);
  const [error, setError] = useState("");

  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  const mechanicMarkerRef = useRef(null);
  const mapLoadedRef = useRef(false); // prevent double load

  // Fetch SOS details
  useEffect(() => {
    if (!sosId) return;
    const fetchSos = async () => {
      try {
        const res = await api.get(`/api/sos/${sosId}`);
        setSos(res.data);
        setStatus(res.data.status);
        if (res.data.shopId) setMechanic(res.data.shopId);
      } catch {
        setError("Failed to load SOS details");
      }
    };
    fetchSos();
  }, [sosId]);

  // Load Google Maps only once
  useEffect(() => {
    if (!sos || mapLoadedRef.current) return;

    // Check if already loaded
    if (window.google && window.google.maps) {
      initMap();
      return;
    }

    mapLoadedRef.current = true;
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY}`;
    script.async = true;
    script.defer = true;
    script.onload = initMap;
    document.head.appendChild(script);
  }, [sos]);

  const initMap = () => {
    if (!sos || !mapRef.current) return;

    const userLat = sos.location.coordinates[1];
    const userLng = sos.location.coordinates[0];

    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: userLat, lng: userLng },
      zoom: 15,
    });

    googleMapRef.current = map;

    // User marker
    new window.google.maps.Marker({
      position: { lat: userLat, lng: userLng },
      map,
      title: "Your Location",
      label: "U"
    });
  };

  // Socket.io connection
  useEffect(() => {
    if (!sosId) return;

    const socket = io(process.env.NEXT_PUBLIC_BACKEND_URL);

    socket.on("connect", () => {
      socket.emit("join_sos_room", sosId);
    });

    socket.on("sos_accepted", (data) => {
      setStatus("ACCEPTED");
      setMechanic(data.shop);
    });

    socket.on("location_update", ({ lat, lng }) => {
      if (!googleMapRef.current) return;

      if (mechanicMarkerRef.current) {
        mechanicMarkerRef.current.setPosition({ lat, lng });
      } else {
        mechanicMarkerRef.current = new window.google.maps.Marker({
          position: { lat, lng },
          map: googleMapRef.current,
          title: "Mechanic",
          label: "M"
        });
      }
      googleMapRef.current.panTo({ lat, lng });
    });

    socket.on("sos_status_update", ({ status }) => {
      setStatus(status);
    });

    socket.on("bill_generated", () => {
      router.push(`/billing/${sosId}`);
    });

    return () => socket.disconnect();
  }, [sosId]);

  const getStatusMessage = () => {
    switch (status) {
      case "PENDING": return "🔍 Looking for nearby mechanics...";
      case "ACCEPTED": return "✅ Mechanic accepted! On the way...";
      case "EN_ROUTE": return "🚗 Mechanic is on the way!";
      case "ARRIVED": return "📍 Mechanic has arrived!";
      case "COMPLETED": return "🔧 Repair completed!";
      case "BILLED": return "💰 Bill generated!";
      default: return "Processing...";
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "PENDING": return "bg-yellow-50 text-yellow-700 border-yellow-300";
      case "ACCEPTED":
      case "EN_ROUTE": return "bg-blue-50 text-blue-700 border-blue-300";
      case "ARRIVED": return "bg-purple-50 text-purple-700 border-purple-300";
      case "COMPLETED":
      case "BILLED": return "bg-green-50 text-green-700 border-green-300";
      default: return "bg-gray-50 text-gray-700 border-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <button
          onClick={() => router.push("/")}
          className="text-gray-500 hover:text-gray-700 text-sm"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-red-500">🔧 Live Tracking</h1>
        <div></div>
      </div>

      {/* Status banner */}
      <div className={`mx-4 mt-4 px-4 py-3 rounded-lg border text-sm font-medium ${getStatusColor()}`}>
        {getStatusMessage()}
      </div>

      {/* Map */}
      <div
        ref={mapRef}
        className="mx-4 mt-4 rounded-xl overflow-hidden shadow-md"
        style={{ height: "400px" }}
      />

      {/* Mechanic details */}
      {mechanic && (
        <div className="mx-4 mt-4 bg-white rounded-xl shadow-sm p-4">
          <h3 className="font-semibold text-gray-800 mb-2">🔧 Mechanic Details</h3>
          <p className="text-gray-600 text-sm">Name: {mechanic.name}</p>
          <p className="text-gray-600 text-sm">Phone: {mechanic.phone}</p>
          <p className="text-gray-600 text-sm">Address: {mechanic.address}</p>
        </div>
      )}

      {/* SOS details */}
      {sos && (
        <div className="mx-4 mt-4 bg-white rounded-xl shadow-sm p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-2">📋 SOS Details</h3>
          <p className="text-gray-600 text-sm">Issue: {sos.issueType}</p>
          <p className="text-gray-600 text-sm">Status: {status}</p>
          {sos.description && (
            <p className="text-gray-600 text-sm">Note: {sos.description}</p>
          )}
        </div>
      )}

      {error && (
        <div className="mx-4 mt-4 bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg text-sm">
          ⚠️ {error}
        </div>
      )}
    </div>
  );
}