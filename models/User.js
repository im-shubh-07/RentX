const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please enter full name"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Please enter email address"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Please enter password"],
      minlength: 6,
    },
    googleId: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      default: "",
    },
    // User will choose: Guest (Rent) ya Host (List)
    role: {
      type: String,
      enum: ["guest", "host", "admin"],
      default: "guest",
    },
    // Aadhaar / DigiLocker Verification
    kycStatus: {
      type: String,
      enum: ["unverified", "pending", "verified"],
      default: "unverified",
    },
    kycDetails: {
      idType: { type: String, default: "Aadhaar Card" },
      idNumber: { type: String, default: "" },
      address: { type: String, default: "" },
      documentPhoto: { type: String, default: "" },
      isSubmitted: { type: Boolean, default: false },
      submittedAt: { type: Date },
    },
    aadhaarNumber: {
      type: String,
      default: "",
    },
    drivingLicense: {
      type: String,
      default: "",
    },
    // AI Trust Score (Notebook point: Behavioral scoring between owners & renters)
    trustScore: {
      type: Number,
      default: 100, // Starts with 100/100 perfect score
      min: 0,
      max: 100,
    },
    // Escrow digital wallet
    walletBalance: {
      type: Number,
      default: 25000,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("User", userSchema);
