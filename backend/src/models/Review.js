const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    sosRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SosRequest",
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);
reviewSchema.index({ userId: 1, sosRequestId: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);