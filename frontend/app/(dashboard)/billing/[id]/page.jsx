"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";

export default function BillingPage() {
  const { id } = useParams();
  const router = useRouter();
  const [billing, setBilling] = useState(null);
  const [sos, setSos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchBill();
  }, [id]);

  const fetchBill = async () => {
    try {
      const res = await api.get(`/api/billing/${id}`);
      setBilling(res.data.billing);
      setSos(res.data.sos);
      setPaid(res.data.billing.isPaid);
    } catch (err) {
      console.error("Failed to fetch bill", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async () => {
    setPaying(true);
    try {
      await api.patch(`/api/billing/${id}/pay`);
      setPaid(true);
    } catch (err) {
      alert(err?.response?.data?.message || "Payment failed");
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading bill...</p>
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
          ← Home
        </button>
        <h1 className="text-lg font-bold text-red-500">💰 Bill Details</h1>
        <div></div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6">

        
        {paid && (
          <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg mb-6 text-center font-medium">
            ✅ Payment Successful! Thank you.
          </div>
        )}

        
        {sos?.shop && (
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
            <h3 className="font-semibold text-gray-800 mb-2">🔧 Mechanic</h3>
            <p className="text-gray-600 text-sm">Name: {sos.shop.name}</p>
            <p className="text-gray-600 text-sm">Phone: {sos.shop.phone}</p>
          </div>
        )}

        
        {billing && (
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
            <h3 className="font-semibold text-gray-800 mb-4">📋 Bill Breakdown</h3>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Issue Type</span>
                <span className="font-medium text-gray-800">{sos?.issueType}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Base Repair Cost</span>
                <span className="font-medium text-gray-800">₹{billing.baseFare}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Distance Travelled</span>
                <span className="font-medium text-gray-800">{billing.distanceKm} km</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600 text-sm">Travel Charge</span>
                <span className="font-medium text-gray-800">₹{billing.distanceCharge}</span>
              </div>

              <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                <span className="font-bold text-gray-800">Total Amount</span>
                <span className="font-bold text-xl text-red-500">₹{billing.total}</span>
              </div>
            </div>
          </div>
        )}

        
        {!paid ? (
          <button
            onClick={handlePay}
            disabled={paying}
            className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl transition disabled:opacity-50"
          >
            {paying ? "Processing..." : `💳 Pay ₹${billing?.total}`}
          </button>
        ) : (
          <button
            onClick={() => router.push("/history")}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-4 rounded-xl transition"
          >
            View History
          </button>
        )}

      </div>
    </div>
  );
}