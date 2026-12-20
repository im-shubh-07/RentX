const express = require("express");
const router = express.Router();
const User = require("../models/User.js");
const Asset = require("../models/Assets.js");
const Booking = require("../models/Booking.js");
const Ticket = require("../models/Ticket.js");
const { isAdmin } = require("../middleware/auth.js");

function respondAfterAction(req, res, payload) {
  const isAjax =
    req.headers["x-requested-with"] === "XMLHttpRequest" ||
    (req.headers.accept && req.headers.accept.includes("application/json"));

  if (isAjax) {
    return res.json({ success: true, ...payload });
  }
  return res.redirect("/admin/dashboard");
}

async function restoreBookingStock(booking) {
  if (!booking || !booking.asset) return;
  const asset = await Asset.findById(booking.asset);
  if (asset) {
    const returnedQty = Number(booking.quantity) || 1;
    asset.quantity = (Number(asset.quantity) || 0) + returnedQty;
    asset.isAvailable = true;
    await asset.save();
    console.log(`📈 Stock Restored: ${asset.title} new quantity is ${asset.quantity}`);
  }
}

// ADMIN DASHBOARD
router.get("/dashboard", isAdmin, async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    const assets = await Asset.find({}).populate("host").sort({ createdAt: -1 });
    const bookings = await Booking.find({})
      .populate("guest")
      .populate("host")
      .populate("asset")
      .sort({ createdAt: -1 });

    const totalUsers = users.length;
    const hostsCount = users.filter((u) => u.role === "host").length;
    const guestsCount = users.filter((u) => u.role === "guest").length;
    const totalAssets = assets.length;

    const activeBookings = bookings.filter((b) => b.escrowStatus === "held_in_escrow");
    const activeEscrowVault = activeBookings.reduce((sum, b) => sum + (b.totalPaid || 0), 0);
    const platformRevenue = bookings.reduce((sum, b) => sum + (b.platformFee || 199), 0);

    const stats = {
      totalUsers,
      hostsCount,
      guestsCount,
      totalAssets,
      activeBookingsCount: activeBookings.length,
      activeEscrowVault,
      platformRevenue,
    };

    const tickets = await Ticket.find({}).sort({ createdAt: -1 });

    res.render("admin/dashboard.ejs", { users, assets, bookings, stats, tickets });
  } catch (err) {
    console.error("Admin dashboard error:", err);
    res.status(500).send("Error loading admin dashboard: " + err.message);
  }
});

// APPROVE / REJECT / DELETE ASSET
router.post("/assets/:id/approve", isAdmin, async (req, res) => {
  try {
    await Asset.findByIdAndUpdate(req.params.id, { status: "published", isAvailable: true });
    return respondAfterAction(req, res, { status: "published" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/assets/:id/reject", isAdmin, async (req, res) => {
  try {
    await Asset.findByIdAndUpdate(req.params.id, { status: "rejected" });
    return respondAfterAction(req, res, { status: "rejected" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/assets/:id/delete", isAdmin, async (req, res) => {
  try {
    await Asset.findByIdAndDelete(req.params.id);
    return respondAfterAction(req, res, { deleted: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// FINAL ESCROW RELEASE (RESTORES STOCK)
router.post("/bookings/:id/release-final-escrow", isAdmin, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (booking) {
      booking.escrowStatus = "released_to_host";
      booking.bookingStatus = "completed";
      await booking.save();
      await restoreBookingStock(booking);
    }
    return respondAfterAction(req, res, {
      bookingStatus: "completed",
      escrowStatus: "released_to_host",
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// FORCE RELEASE ESCROW TO HOST
router.post("/bookings/:id/escrow-release", isAdmin, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (booking) {
      booking.escrowStatus = "released_to_host";
      booking.bookingStatus = "completed";
      await booking.save();
      await restoreBookingStock(booking);
    }
    return respondAfterAction(req, res, {
      bookingStatus: "completed",
      escrowStatus: "released_to_host",
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// FORCE REFUND ESCROW TO GUEST
router.post("/bookings/:id/escrow-refund", isAdmin, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (booking) {
      booking.escrowStatus = "refunded_to_guest";
      booking.bookingStatus = "cancelled";
      await booking.save();
      await restoreBookingStock(booking);
    }
    return respondAfterAction(req, res, {
      bookingStatus: "cancelled",
      escrowStatus: "refunded_to_guest",
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// TOGGLE USER KYC
router.post("/users/:id/toggle-kyc", isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (user && user.role !== "admin") {
      user.kycStatus = user.kycStatus === "verified" ? "pending" : "verified";
      await user.save();
    }
    return respondAfterAction(req, res, { kycStatus: user ? user.kycStatus : "pending" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// RESOLVE SUPPORT TICKET
router.post("/tickets/:id/resolve", isAdmin, async (req, res) => {
  try {
    const reply = req.body.adminReply || "Issue resolved by RentX Support Mediation Team.";
    await Ticket.findByIdAndUpdate(req.params.id, {
      status: "resolved",
      adminReply: reply,
    });
    return respondAfterAction(req, res, { status: "resolved", adminReply: reply });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;