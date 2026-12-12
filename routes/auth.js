const express = require("express");
const router = express.Router();
const User = require("../models/User.js");
const { isLoggedIn } = require("../middleware/auth.js");

// HOME ROUTE
router.get("/", (req, res) => {
  if (req.session.role === "admin") {
    return res.redirect("/admin/dashboard");
  } else if (req.session.role === "host") {
    return res.redirect("/host/dashboard");
  }
  res.redirect("/assets");
});

// REGISTRATION
router.get("/registration", (req, res) => {
  res.render("users/registration.ejs");
});

router.post("/registration", async (req, res) => {
  const userData = req.body;

  if (userData.role === "guest") {
    userData.kycStatus = "verified";
    userData.trustScore = 100;
  } else {
    userData.kycStatus = "pending";
  }

  const newUser = new User(userData);
  await newUser.save();
  res.redirect("/login");
});

// LOGIN
router.get("/login", (req, res) => {
  res.render("users/login.ejs");
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email, password });

  if (!user) {
    return res.send("Wrong email or password! <a href='/login'>Try Again</a>");
  }

  req.session.userId = user._id;
  req.session.role = user.role;

  req.session.save(() => {
    if (user.role === "admin") {
      res.redirect("/admin/dashboard");
    } else if (user.role === "host") {
      res.redirect("/host/dashboard");
    } else {
      res.redirect("/assets");
    }
  });
});

// PROFILE
router.get("/profile", isLoggedIn, async (req, res) => {
  const user = await User.findById(req.session.userId);
  res.render("users/profile.ejs", { user });
});

router.post("/profile", isLoggedIn, async (req, res) => {
  const { name, phone } = req.body;
  await User.findByIdAndUpdate(req.session.userId, { name, phone });
  res.redirect("/profile");
});

// LOGOUT
router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

module.exports = router;