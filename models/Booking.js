const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Asset",
      required: [true, "Booking must have an asset"],
    },
    assetTitle: {
      type: String,
      required: [true, "Asset title is required"],
    },
    guest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Booking must have a guest"],
    },
    guestName: {
      type: String,
      required: [true, "Guest name is required"],
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Booking must have a host"],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },
    totalDays: {
      type: Number,
      default: 1,
    },
    // 📦 Booked Quantity (Guest ne kitni units rent ki hain)
    quantity: {
      type: Number,
      default: 1,
      min: [1, "Quantity must be at least 1"],
    },
    dailyRate: {
      type: Number,
      required: [true, "Daily rate is required"],
    },
    rentalAmount: {
      type: Number,
      required: [true, "Rental amount is required"],
    },
    securityDeposit: {
      type: Number,
      required: [true, "Security deposit is required"],
    },
    platformFee: {
      type: Number,
      default: 199,
    },
    totalPaid: {
      type: Number,
      required: [true, "Total paid amount is required"],
    },
    escrowStatus: {
      type: String,
      enum: ["unpaid", "held_in_escrow", "released_to_host", "refunded_to_guest", "disputed"],
      default: "unpaid",
    },
    bookingStatus: {
      type: String,
      enum: [
        "pending_host_approval",
        "accepted_by_host",
        "rejected_by_host",
        "paid_escrow_locked",
        "asset_handed_over",
        "return_inspection_passed",
        "damage_reported",
        "completed",
        "cancelled",
      ],
      default: "pending_host_approval",
    },
    // ❌ Auto-rejection reason (Jab stock full ho jaye ya host reject kare)
    rejectionReason: {
      type: String,
      default: "",
    },
    beforeUsePhotos: [String],
    afterUsePhotos: [String],
    handoverOtp: {
      type: String,
      default: "1234",
    },
    handoverVerifiedAt: {
      type: Date,
    },
    inspectionStatus: {
      isPassed: {
        type: Boolean,
        default: false,
      },
      damageReported: {
        type: Boolean,
        default: false,
      },
      conditionNote: {
        type: String,
        default: "",
      },
      estimatedDamageCost: {
        type: Number,
        default: 0,
      },
    },
    review: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
        default: 5,
      },
      comment: {
        type: String,
        default: "",
      },
    },
    smartContractTx: {
      type: String,
      default: () => "0x" + Math.random().toString(16).substring(2, 10) + "...escrow",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);