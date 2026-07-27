const express = require("express");
const router = express.Router();
const {
  registerShop,
  getNearbyShops,
  getShopById,
  updateAvailability,
  getAllShops,
  verifyShop,
  getMyShop
} = require("../controllers/shopController");
const { authenticate, authorize } = require("../middleware/authMiddleware");


router.get("/myshop", authenticate, authorize("MECHANIC"), getMyShop);
router.get("/nearby", getNearbyShops);
router.get("/:id", getShopById);


router.post("/register", authenticate, authorize("MECHANIC"), registerShop);
router.patch("/availability", authenticate, authorize("MECHANIC"), updateAvailability);


router.get("/", authenticate, authorize("ADMIN"), getAllShops);
router.patch("/:id/verify", authenticate, authorize("ADMIN"), verifyShop);

module.exports = router;