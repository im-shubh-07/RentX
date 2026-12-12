const express = require("express");
const router = express.Router();
const Ticket = require("../models/Ticket.js");
const User = require("../models/User.js");
const { isLoggedIn } = require("../middleware/auth.js");

router.get("/", isLoggedIn, async (req, res) => {
  try {
    const myTickets = await Ticket.find({ user: req.session.userId }).sort({ createdAt: -1 });
    res.render("support/index.ejs", { myTickets });
  } catch (err) {
    res.status(500).send("Support Error: " + err.message);
  }
});

router.post("/ticket", isLoggedIn, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const { category, contractId, subject, message } = req.body;

    const newTicket = new Ticket({
      user: user._id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      contractId: contractId || "",
      category,
      subject,
      message,
      status: "open",
    });

    await newTicket.save();
    console.log("✅ New Support Ticket Raised by:", user.name);
    res.redirect("/support");
  } catch (err) {
    res.status(500).send("Ticket Save Error: " + err.message);
  }
});

module.exports = router;