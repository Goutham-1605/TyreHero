const express = require("express");
const router = express.Router();
const { generateBill, getBill, markAsPaid } = require("../controllers/billingController");
const { authenticate, authorize } = require("../middleware/authMiddleware");


router.post("/:sosId", authenticate, authorize("MECHANIC"), generateBill);


router.get("/:sosId", authenticate, getBill);


router.patch("/:sosId/pay", authenticate, authorize("USER"), markAsPaid);

module.exports = router;