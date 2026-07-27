const Shop = require("../models/Shop");


const registerShop = async (req, res) => {
  try {
    const { name, phone, address, services, lat, lng } = req.body;

    
    const existingShop = await Shop.findOne({ ownerId: req.user.userId });
    if (existingShop) {
      return res.status(409).json({ message: "You already have a registered shop" });
    }

    const shop = await Shop.create({
      name,
      phone,
      address,
      services,
      ownerId: req.user.userId,
      ownerName: req.user.name,
      location: {
        type: "Point",
        coordinates: [lng, lat] 
      }
    });

    res.status(201).json({ message: "Shop registered successfully", shop });
  } catch (error) {
    res.status(500).json({ message: "Failed to register shop", error: error.message });
  }
};


const getNearbyShops = async (req, res) => {
  try {
    const { lat, lng, radius = 5000 } = req.query;
    

    if (!lat || !lng) {
      return res.status(400).json({ message: "lat and lng are required" });
    }

    const shops = await Shop.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseFloat(radius)
        }
      },
      isVerified: true,
      isAvailable: true
    });

    res.json({ count: shops.length, shops });
  } catch (error) {
    res.status(500).json({ message: "Failed to get nearby shops", error: error.message });
  }
};

const getShopById = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id).populate("ownerId", "name email phone");
    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }
    res.json(shop);
  } catch (error) {
    res.status(500).json({ message: "Failed to get shop", error: error.message });
  }
};

const updateAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body;

    const shop = await Shop.findOneAndUpdate(
      { ownerId: req.user.userId },
      { isAvailable },
      { new: true } 
    );

    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    res.json({ message: "Availability updated", shop });
  } catch (error) {
    res.status(500).json({ message: "Failed to update availability", error: error.message });
  }
};


const getAllShops = async (req, res) => {
  try {
    const shops = await Shop.find().populate("ownerId", "name email");
    res.json({ count: shops.length, shops });
  } catch (error) {
    res.status(500).json({ message: "Failed to get shops", error: error.message });
  }
};


const verifyShop = async (req, res) => {
  try {
    const shop = await Shop.findByIdAndUpdate(
      req.params.id,
      { isVerified: true },
      { new: true }
    );
    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }
    res.json({ message: "Shop verified successfully", shop });
  } catch (error) {
    res.status(500).json({ message: "Failed to verify shop", error: error.message });
  }
};
const getMyShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({ ownerId: req.user.userId });
    if (!shop) {
      return res.status(404).json({ message: "No shop found" });
    }
    res.json(shop);
  } catch (error) {
    res.status(500).json({ message: "Failed to get shop", error: error.message });
  }
};

module.exports = {
  registerShop,
  getNearbyShops,
  getShopById,
  updateAvailability,
  getAllShops,
  verifyShop,
  getMyShop
};