const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking.js");
const { isGuest } = require("../middleware/auth.js");

router.get("/dashboard", isGuest, async (req, res) => {
  try {
    const myBookings = await Booking.find({ guest: req.session.userId }).sort({ createdAt: -1 });
    res.render("guest/dashboard.ejs", { myBookings });
  } catch (err) {
    res.status(500).send("Dashboard Error: " + err.message);
  }
});

module.exports = router;