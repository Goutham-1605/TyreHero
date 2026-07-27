const mongoose = require("mongoose");

const sosRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop"
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number], 
        required: true
      }
    },
    issueType: {
      type: String,
      enum: ["PUNCTURE", "PETROL", "BOTH"],
      required: true
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "EN_ROUTE", "ARRIVED", "COMPLETED", "BILLED", "CANCELLED"],
      default: "PENDING"
    },
    description: {
      type: String
    },
    billing: {
      baseFare: { type: Number },
      distanceKm: { type: Number },
      distanceCharge: { type: Number },
      total: { type: Number },
      isPaid: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

sosRequestSchema.index({ location: "2dsphere" });
sosRequestSchema.index({ userId: 1, status: 1 });
sosRequestSchema.index({ shopId: 1, status: 1 });

module.exports = mongoose.model("SosRequest", sosRequestSchema);