const express = require("express");
const router = express.Router();
const Asset = require("../models/Assets.js");
const Booking = require("../models/Booking.js");
const User = require("../models/User.js");
const { isHost } = require("../middleware/auth.js");
const upload = require("../config/multer.js");

// HOST DASHBOARD (Sirf is host ke assets aur bookings)
router.get("/dashboard", isHost, async (req, res) => {
  try {
    const hostId = req.session.userId;

    const myAssets = await Asset.find({ host: hostId });
    const myAssetIds = myAssets.map((a) => a._id);

    const receivedBookings = await Booking.find({
      $or: [{ host: hostId }, { asset: { $in: myAssetIds } }],
    }).sort({ createdAt: -1 });

    let totalEarnings = 0;
    receivedBookings.forEach((b) => {
      if (b.escrowStatus === "released_to_host") {
        totalEarnings += b.rentalAmount || 0;
      }
    });

    res.render("host/dashboard.ejs", { myAssets, receivedBookings, totalEarnings });
  } catch (err) {
    res.status(500).send("Host Dashboard Error: " + err.message);
  }
});

// HOST KYC VERIFICATION PAGE
router.get("/kyc", isHost, async (req, res) => {
  try {
    const hostUser = await User.findById(req.session.userId);
    res.render("host/kyc.ejs", { hostUser });
  } catch (err) {
    res.status(500).send("KYC Page Error: " + err.message);
  }
});

// SUBMIT HOST KYC DETAILS
router.post("/kyc", isHost, upload.single("kycDocument"), async (req, res) => {
  try {
    const { idType, idNumber, phone, address } = req.body;
    const hostUser = await User.findById(req.session.userId);

    if (!hostUser) return res.redirect("/login");

    let docUrl = hostUser.kycDetails?.documentPhoto || "";
    if (req.file) {
      docUrl = req.file.path && req.file.path.startsWith("http")
        ? req.file.path
        : "/uploads/" + req.file.filename;
    }

    if (phone) hostUser.phone = phone;
    hostUser.kycDetails = {
      idType,
      idNumber,
      address,
      documentPhoto: docUrl,
      isSubmitted: true,
      submittedAt: new Date(),
    };

    await hostUser.save();
    console.log(`✅ KYC Submitted by Host: ${hostUser.name}`);
    res.send("<script>alert('✅ Aapke KYC documents Admin verification ke liye submit ho gaye hain!'); window.location.href='/host/dashboard';</script>");
  } catch (err) {
    res.status(500).send("KYC Submit Error: " + err.message);
  }
});

// HOST TRACK BOOKING LIFECYCLE
router.get("/track/:id", isHost, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.redirect("/host/dashboard");
    res.render("host/track.ejs", { booking });
  } catch (err) {
    res.status(500).send("Tracking Error: " + err.message);
  }
});

// HOST LISTINGS (Sirf logged-in host ke apne listed items)
router.get("/listings", isHost, async (req, res) => {
  try {
    const myAssets = await Asset.find({ host: req.session.userId }).sort({ createdAt: -1 });
    res.render("host/listings.ejs", { myAssets });
  } catch (err) {
    res.status(500).send("Listings Error: " + err.message);
  }
});

module.exports = router;