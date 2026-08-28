const SosRequest = require("../models/SosRequest");
const Shop = require("../models/shop");
const haversineDistance = require("../utils/haversine");
const devpulse = require("../utils/devpulse");


const BASE_FARES = {
  PUNCTURE: 150,
  PETROL: 100,
  BOTH: 220
};

const RATE_PER_KM = 10;
const MINIMUM_TRAVEL_CHARGE = 50;

const generateBill = async (req, res) => {
  try {
    const { sosId } = req.params;


    const sos = await SosRequest.findById(sosId);
    if (!sos) {
      return res.status(404).json({ message: "SOS not found" });
    }

  
    if (sos.status !== "COMPLETED") {
      return res.status(400).json({ 
        message: "Cannot generate bill — SOS not completed yet" 
      });
    }

    
    if (sos.billing && sos.billing.total) {
      return res.status(409).json({ 
        message: "Bill already generated",
        billing: sos.billing
      });
    }

   
    const shop = await Shop.findById(sos.shopId);
    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    
    const shopLat = shop.location.coordinates[1];
    const shopLng = shop.location.coordinates[0];
    const userLat = sos.location.coordinates[1];
    const userLng = sos.location.coordinates[0];

    const distanceKm = haversineDistance(shopLat, shopLng, userLat, userLng);

    if (isNaN(distanceKm)) {
      devpulse.emit({
        service: "billing",
        eventType: "fare_calculation_error",
        severity: "error",
        message: "Haversine distance calculation failed — missing or invalid coordinates",
        metadata: { sosId, shopId: shop._id.toString() },
      });
      return res.status(500).json({
        message: "Failed to calculate distance — invalid location data"
      });
    }

 
    const rawTravelCharge = distanceKm * RATE_PER_KM;
    const distanceCharge = Math.max(rawTravelCharge, MINIMUM_TRAVEL_CHARGE);


    const baseFare = BASE_FARES[sos.issueType];


    const total = baseFare + distanceCharge;


    sos.billing = {
      baseFare,
      distanceKm,
      distanceCharge: parseFloat(distanceCharge.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      isPaid: false
    };
    sos.status = "BILLED";
    await sos.save();

    devpulse.emit({
      service: "billing",
      eventType: "fare_calculated",
      severity: "info",
      message: `Bill generated: ₹${total.toFixed(2)} for ${sos.issueType} (${distanceKm.toFixed(2)}km)`,
      metadata: { sosId, issueType: sos.issueType, distanceKm, total: parseFloat(total.toFixed(2)) },
    });


    const { getIO } = require("../sockets/index");
    const io = getIO();
    io.to(`sos:${sosId}`).emit("bill_generated", {
      billing: sos.billing,
      message: `Your total bill is ₹${total.toFixed(2)}`
    });

    res.json({
      message: "Bill generated successfully",
      billing: sos.billing,
      breakdown: {
        issueType: sos.issueType,
        baseFare: `₹${baseFare}`,
        distanceKm: `${distanceKm} km`,
        distanceCharge: `₹${distanceCharge.toFixed(2)}`,
        total: `₹${total.toFixed(2)}`
      }
    });
  } catch (error) {
    devpulse.emit({
      service: "billing",
      eventType: "bill_generation_error",
      severity: "error",
      message: `Bill generation failed: ${error.message}`,
      metadata: { sosId: req.params.sosId },
    });
    res.status(500).json({ message: "Failed to generate bill", error: error.message });
  }
};


const getBill = async (req, res) => {
  try {
    const { sosId } = req.params;

    const sos = await SosRequest.findById(sosId)
      .populate("userId", "name phone")
      .populate("shopId", "name phone");

    if (!sos) {
      return res.status(404).json({ message: "SOS not found" });
    }

    if (!sos.billing || !sos.billing.total) {
      return res.status(404).json({ message: "Bill not generated yet" });
    }

    res.json({
      sos: {
        id: sos._id,
        issueType: sos.issueType,
        status: sos.status,
        user: sos.userId,
        shop: sos.shopId
      },
      billing: sos.billing
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to get bill", error: error.message });
  }
};


const markAsPaid = async (req, res) => {
  try {
    const { sosId } = req.params;

    const sos = await SosRequest.findOneAndUpdate(
      { 
        _id: sosId, 
        userId: req.user.userId,
        status: "BILLED",
        "billing.isPaid": false
      },
      { "billing.isPaid": true },
      { new: true }
    );

    if (!sos) {
      return res.status(400).json({ 
        message: "Bill not found or already paid" 
      });
    }

    devpulse.emit({
      service: "billing",
      eventType: "payment_received",
      severity: "info",
      message: `Payment received: ₹${sos.billing.total}`,
      metadata: { sosId, amount: sos.billing.total },
    });

    
    const { getIO } = require("../sockets/index");
    const io = getIO();
    io.to(`sos:${sosId}`).emit("payment_received", {
      message: "Payment received! Thank you.",
      amount: sos.billing.total
    });

    res.json({ 
      message: "Payment successful!",
      billing: sos.billing
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to mark as paid", error: error.message });
  }
};

module.exports = { generateBill, getBill, markAsPaid };