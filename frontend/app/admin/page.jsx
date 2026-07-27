"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(null);

  useEffect(() => {
    fetchShops();
  }, []);

  const fetchShops = async () => {
    try {
      const res = await api.get("/api/shops");
      setShops(res.data.shops);
    } catch (err) {
      console.error("Failed to fetch shops", err);
    } finally {
      setLoading(false);
    }
  };

  const verifyShop = async (shopId) => {
    setVerifying(shopId);
    try {
      await api.patch(`/api/shops/${shopId}/verify`);
      
      setShops(shops.map(shop =>
        shop._id === shopId ? { ...shop, isVerified: true } : shop
      ));
    } catch (err) {
      alert("Failed to verify shop");
    } finally {
      setVerifying(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      
      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-red-500">🔧 TyreHero Admin</h1>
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

      <div className="max-w-2xl mx-auto px-4 py-6">

        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-3xl font-bold text-red-500">{shops.length}</p>
            <p className="text-gray-500 text-sm mt-1">Total Shops</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 text-center">
            <p className="text-3xl font-bold text-green-500">
              {shops.filter(s => s.isVerified).length}
            </p>
            <p className="text-gray-500 text-sm mt-1">Verified Shops</p>
          </div>
        </div>

        
        <h3 className="font-semibold text-gray-800 mb-3">All Registered Shops</h3>

        {shops.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <p className="text-gray-500">No shops registered yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {shops.map((shop) => (
              <div
                key={shop._id}
                className="bg-white rounded-xl shadow-sm p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-gray-800">{shop.name}</p>
                      {shop.isVerified ? (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                          ✅ Verified
                        </span>
                      ) : (
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                          ⏳ Pending
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-sm">📞 {shop.phone}</p>
                    <p className="text-gray-500 text-sm">📍 {shop.address}</p>
                    <p className="text-gray-500 text-sm">
                      🔧 {shop.services.join(", ")}
                    </p>
                    <p className="text-gray-400 text-xs mt-1">
                      {shop.isAvailable ? "🟢 Available" : "🔴 Unavailable"}
                    </p>
                  </div>

                  {!shop.isVerified && (
                    <button
                      onClick={() => verifyShop(shop._id)}
                      disabled={verifying === shop._id}
                      className="ml-3 bg-green-500 hover:bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-50"
                    >
                      {verifying === shop._id ? "Verifying..." : "Verify"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}