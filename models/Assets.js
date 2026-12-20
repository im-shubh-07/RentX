const mongoose = require("mongoose");

const assetSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please enter equipment title"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Please select category"],
      enum: ["cameras", "farming", "vehicles", "construction", "electronics", "tools"],
    },
    description: {
      type: String,
      required: [true, "Please enter description"],
      trim: true,
    },
    pricePerDay: {
      type: Number,
      required: [true, "Please enter daily rental rate"],
    },
    securityDeposit: {
      type: Number,
      required: [true, "Please enter security deposit amount"],
    },
    // 📦 Stock & Inventory Quantity
    quantity: {
      type: Number,
      default: 1,
      min: [0, "Quantity cannot be negative"],
    },
    location: {
      city: {
        type: String,
        default: "Patna",
      },
      state: {
        type: String,
        default: "Bihar",
      },
      address: {
        type: String,
        default: "BPMCE Campus, Madhepura",
      },
      lat: {
        type: Number,
        default: 25.9255,
      },
      lng: {
        type: Number,
        default: 86.7915,
      },
    },
    specs: [
      {
        type: String,
      },
    ],
    images: [
      {
        type: String,
        default: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80",
      },
    ],
    // Host reference
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Asset must belong to a host"],
    },
    // Notebook Step 1: Asset Verification
    assetVerification: {
      isVerified: {
        type: Boolean,
        default: false,
      },
      serialNumber: {
        type: String,
        default: "",
      },
    },
    // Notebook Step 3: AI Approval (Integrity & Condition Check)
    aiApproval: {
      isApproved: {
        type: Boolean,
        default: true,
      },
      conditionScore: {
        type: Number,
        default: 95,
      },
    },
    // Notebook Step 4: Published Status
    status: {
      type: String,
      enum: ["pending_approval", "published", "rejected", "rented", "maintenance"],
      default: "pending_approval", // 🔒 Default Admin approval ke liye rukega
    },
    isAvailable: {
      type: Boolean,
      default: true, // 🟢 Rent par jane par false hoga
    },
    // ⭐ Auto-Updated Rating & Review Count
    averageRating: {
      type: Number,
      default: 0,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    // IoT Live GPS Telematics
    telematics: {
      deviceId: {
        type: String,
        default: () => "GPS-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
      },
      speed: {
        type: Number,
        default: 0,
      },
      battery: {
        type: Number,
        default: 95,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Asset", assetSchema);