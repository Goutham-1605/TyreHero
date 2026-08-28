const { getIO } = require("../sockets/index");
const SosRequest = require("../models/SosRequest");
const Shop = require("../models/shop");
const devpulse = require("../utils/devpulse");


const createSos = async (req, res) => {
  try {
    const { lat, lng, issueType, description } = req.body;
    const userId = req.user.userId;

    const nearbyShops = await Shop.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: 5000
        }
      },
      isVerified: true,
      isAvailable: true,
      services: { $in: [issueType, "BOTH"] }
    }).limit(10);

    console.log(`Found ${nearbyShops.length} nearby shops`);

    if (nearbyShops.length === 0) {
      devpulse.emit({
        service: "booking",
        eventType: "no_mechanics_found",
        severity: "warning",
        message: `No mechanics found within 5km for issue type: ${issueType}`,
        metadata: { issueType, maxDistanceMeters: 5000 },
      });
      return res.status(404).json({ 
        message: "No mechanics available nearby. Try again in some time." 
      });
    }

    const sos = await SosRequest.create({
      userId,
      issueType,
      description,
      location: {
        type: "Point",
        coordinates: [parseFloat(lng), parseFloat(lat)]
      },
      status: "PENDING"
    });

    devpulse.emit({
      service: "booking",
      eventType: "sos_created",
      severity: "info",
      message: `SOS created, ${nearbyShops.length} nearby shops notified`,
      metadata: { sosId: sos._id.toString(), issueType, nearbyShopsCount: nearbyShops.length },
    });

    
    const io = getIO();
    nearbyShops.forEach((shop) => {
      const roomName = `shop:${shop._id.toString()}`;
      console.log(`Emitting NEARBY_SOS to ${roomName}`);
      io.to(roomName).emit("NEARBY_SOS", { sos });
    });

    res.status(201).json({ 
      message: "SOS created! Searching for mechanics...",
      sos,
      nearbyShops
    });
  } catch (error) {
    devpulse.emit({
      service: "booking",
      eventType: "sos_creation_error",
      severity: "error",
      message: `SOS creation failed: ${error.message}`,
      metadata: {},
    });
    res.status(500).json({ message: "Failed to create SOS", error: error.message });
  }
};


const acceptSos = async (req, res) => {
  try {
    const { id } = req.params;

    const shop = await Shop.findOne({ ownerId: req.user.userId });
    if (!shop) {
      return res.status(404).json({ message: "You don't have a registered shop" });
    }

    const sos = await SosRequest.findOneAndUpdate(
      { _id: id, status: "PENDING" },
      { status: "ACCEPTED", shopId: shop._id },
      { new: true }
    );

    if (!sos) {
      devpulse.emit({
        service: "booking",
        eventType: "match_conflict",
        severity: "info",
        message: "SOS already accepted by another mechanic before this one",
        metadata: { sosId: id, shopId: shop._id.toString() },
      });
      return res.status(409).json({ 
        message: "SOS already accepted by another mechanic" 
      });
    }

    devpulse.emit({
      service: "booking",
      eventType: "mechanic_matched",
      severity: "info",
      message: "Mechanic matched to SOS request",
      metadata: { sosId: id, shopId: shop._id.toString() },
    });

  
    const io = getIO();
    io.to(`sos:${id}`).emit("sos_accepted", {
      message: "A mechanic is on the way!",
      shop: {
        name: shop.name,
        phone: shop.phone,
        address: shop.address
      }
    });

    res.json({ message: "SOS accepted! Head to the user location.", sos, shop });
  } catch (error) {
    devpulse.emit({
      service: "booking",
      eventType: "sos_accept_error",
      severity: "error",
      message: `SOS accept failed: ${error.message}`,
      metadata: {},
    });
    res.status(500).json({ message: "Failed to accept SOS", error: error.message });
  }
};


const updateSosStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    
    const validTransitions = {
      "ACCEPTED": "EN_ROUTE",
      "EN_ROUTE": "ARRIVED",
      "ARRIVED": "COMPLETED"
    };

    const sos = await SosRequest.findById(id);
    if (!sos) {
      return res.status(404).json({ message: "SOS not found" });
    }

   
    if (validTransitions[sos.status] !== status) {
      return res.status(400).json({ 
        message: `Cannot transition from ${sos.status} to ${status}` 
      });
    }

    sos.status = status;
    await sos.save();
    const io = getIO();
io.to(`sos:${id}`).emit("sos_status_update", {
  status,
  message: `Mechanic is now ${status}`
});

    res.json({ message: `Status updated to ${status}`, sos });
  } catch (error) {
    res.status(500).json({ message: "Failed to update status", error: error.message });
  }
};


const cancelSos = async (req, res) => {
  try {
    const { id } = req.params;

    const sos = await SosRequest.findOneAndUpdate(
      { 
        _id: id, 
        userId: req.user.userId,
        status: { $in: ["PENDING", "ACCEPTED"] }
      },
      { status: "CANCELLED" },
      { new: true }
    );

    if (!sos) {
      return res.status(400).json({ 
        message: "Cannot cancel — SOS not found or already in progress" 
      });
    }

    res.json({ message: "SOS cancelled", sos });
  } catch (error) {
    res.status(500).json({ message: "Failed to cancel SOS", error: error.message });
  }
};


const getSosById = async (req, res) => {
  try {
    const sos = await SosRequest.findById(req.params.id)
      .populate("userId", "name phone")
      .populate("shopId", "name phone address");

    if (!sos) {
      return res.status(404).json({ message: "SOS not found" });
    }

    res.json(sos);
  } catch (error) {
    res.status(500).json({ message: "Failed to get SOS", error: error.message });
  }
};

const getUserSosHistory = async (req, res) => {
  try {
    const requests = await SosRequest.find({ userId: req.user.userId })
      .sort({ createdAt: -1 }) 
      .populate("shopId", "name phone rating");

    res.json({ count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ message: "Failed to get history", error: error.message });
  }
};


const getMechanicJobs = async (req, res) => {
  try {
    const shop = await Shop.findOne({ ownerId: req.user.userId });
    if (!shop) {
      return res.status(404).json({ message: "No shop found" });
    }

    const jobs = await SosRequest.find({
      shopId: shop._id,
      status: { $in: ["ACCEPTED", "EN_ROUTE", "ARRIVED"] }
    }).populate("userId", "name phone");

    res.json({ count: jobs.length, jobs });
  } catch (error) {
    res.status(500).json({ message: "Failed to get jobs", error: error.message });
  }
};

module.exports = {
  createSos,
  acceptSos,
  updateSosStatus,
  cancelSos,
  getSosById,
  getUserSosHistory,
  getMechanicJobs
};