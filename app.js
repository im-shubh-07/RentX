const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const ejsMate = require("ejs-mate");
const session = require("express-session");

const User = require("./models/User.js");

// Ensure uploads directory exists (important for Render/cloud deploy)
fs.mkdirSync(path.join(__dirname, "public/uploads"), { recursive: true });

// Route Modules
const authRoutes = require("./routes/auth.js");
const assetRoutes = require("./routes/assets.js");
const bookingRoutes = require("./routes/bookings.js");
const guestRoutes = require("./routes/guest.js");
const hostRoutes = require("./routes/host.js");
const adminRoutes = require("./routes/admin.js");
const supportRoutes = require("./routes/support.js");

// View Engine Setup
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: process.env.SESSION_SECRET || "rentx-secret-key",
  resave: false,
  saveUninitialized: false,
}));

// Global User Middleware
app.use(async (req, res, next) => {
  if (req.session.userId) {
    res.locals.currUser = await User.findById(req.session.userId);
    res.locals.userRole = req.session.role;
  } else {
    res.locals.currUser = null;
    res.locals.userRole = null;
  }
  next();
});

// Database Connection
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/rentx_db";
mongoose
  .connect(MONGO_URL)
  .then(() => console.log("connected to DB"))
  .catch((err) => console.log(err));

// Mount Modular Routes
app.use("/", authRoutes);
app.use("/assets", assetRoutes);
app.use("/bookings", bookingRoutes);
app.use("/guest", guestRoutes);
app.use("/host", hostRoutes);
app.use("/admin", adminRoutes);
app.use("/support", supportRoutes);

// Start Server
const PORT = process.env.PORT || 5606;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});