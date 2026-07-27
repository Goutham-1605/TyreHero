const mongoose = require("mongoose");

const shopSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: true 
    },
    ownerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User", 
      required: true 
    },
    phone: { 
      type: String, 
      required: true 
    },
    address: { 
      type: String, 
      required: true 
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
    services: [{ 
      type: String, 
      enum: ["PUNCTURE", "PETROL", "BOTH"] 
    }],
    isVerified: { 
      type: Boolean, 
      default: false 
    },
    isAvailable: { 
      type: Boolean, 
      default: true 
    },
    rating: { 
      type: Number, 
      default: 0, 
      min: 0, 
      max: 5 
    },
    imageUrl: { 
      type: String 
    },
  },
  { timestamps: true }
);
shopSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Shop", shopSchema);