const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const passport = require("passport");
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
  try {
    const userData = req.body;

    if (userData.role === "guest") {
      userData.kycStatus = "verified";
      userData.trustScore = 100;
    } else {
      userData.kycStatus = "pending";
    }

    // Password ko bcrypt se hash karein
    userData.password = await bcrypt.hash(userData.password, 10);

    const newUser = new User(userData);
    await newUser.save();
    res.redirect("/login");
  } catch (err) {
    res.send(`Registration Error: ${err.message} <a href='/registration'>Try Again</a>`);
  }
});

// LOGIN
router.get("/login", (req, res) => {
  res.render("users/login.ejs");
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.send("Wrong email or password! <a href='/login'>Try Again</a>");
    }

    let isMatch = false;
    if (user.password.startsWith("$2")) {
      // Hashed password check
      isMatch = await bcrypt.compare(password, user.password);
    } else {
      // Purane plain-text account ke liye fallback + auto-upgrade to hash
      isMatch = user.password === password;
      if (isMatch) {
        user.password = await bcrypt.hash(password, 10);
        await user.save();
      }
    }

    if (!isMatch) {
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
  } catch (err) {
    res.status(500).send("Login Error: " + err.message);
  }
});

// GOOGLE OAUTH LOGIN
router.get("/auth/google", (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.send("Google Sign-In abhi configure nahi hua hai. <a href='/login'>Back to Login</a>");
  }
  passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
});

router.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (req, res) => {
    req.session.userId = req.user._id;
    req.session.role = req.user.role;

    req.session.save(() => {
      if (req.user.role === "admin") {
        res.redirect("/admin/dashboard");
      } else if (req.user.role === "host") {
        res.redirect("/host/dashboard");
      } else {
        res.redirect("/assets");
      }
    });
  }
);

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