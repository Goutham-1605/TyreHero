const express = require("express");
const router = express.Router();
const {
  createSos,
  acceptSos,
  updateSosStatus,
  cancelSos,
  getSosById,
  getUserSosHistory,
  getMechanicJobs
} = require("../controllers/sosController");
const { authenticate, authorize } = require("../middleware/authMiddleware");


router.post("/", authenticate, authorize("USER"), createSos);
router.get("/history", authenticate, authorize("USER"), getUserSosHistory);
router.patch("/:id/cancel", authenticate, authorize("USER"), cancelSos);

router.patch("/:id/accept", authenticate, authorize("MECHANIC"), acceptSos);
router.patch("/:id/status", authenticate, authorize("MECHANIC"), updateSosStatus);
router.get("/mechanic/jobs", authenticate, authorize("MECHANIC"), getMechanicJobs);


router.get("/:id", authenticate, getSosById);

module.exports = router;