const express = require("express");
const router = express.Router();
const Asset = require("../models/Assets.js");
const User = require("../models/User.js");
const Booking = require("../models/Booking.js");
const { isHost } = require("../middleware/auth.js");
const upload = require("../config/multer.js");

// PUBLIC MARKETPLACE (Only Approved)
router.get("/", async (req, res) => {
  if (req.session.role === "host") {
    return res.redirect("/host/dashboard");
  }

  const { category, search } = req.query;
  let filter = { status: "published" };

  if (category && category !== "all") {
    filter.category = category;
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { "location.city": { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const allAssets = await Asset.find(filter);
  res.render("assets/index.ejs", {
    allAssets,
    selectedCategory: category || "all",
    search: search || "",
  });
});

// ADD EQUIPMENT FORM (Verified Host Only)
router.get("/new", isHost, async (req, res) => {
  const hostUser = await User.findById(req.session.userId);
  if (!hostUser || hostUser.kycStatus !== "verified") {
    return res.send("<script>alert('Aapka Host account abhi Admin se Verified nahi hua hai. Admin ke KYC verify karne ke baad hi aap equipment list kar sakte hain.'); window.location.href='/host/dashboard';</script>");
  }
  res.render("assets/new.ejs");
});

// CREATE EQUIPMENT
router.post("/", isHost, upload.single("imageFile"), async (req, res) => {
  try {
    const hostUser = await User.findById(req.session.userId);
    if (!hostUser || hostUser.kycStatus !== "verified") {
      return res.send("<script>alert('Aapka Host account verified nahi hai!'); window.location.href='/host/dashboard';</script>");
    }

    const { title, category, city, pricePerDay, securityDeposit, quantity, description } = req.body;

    let imageUrl = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80";
    if (req.file) {
      imageUrl = req.file.path && req.file.path.startsWith("http")
        ? req.file.path
        : "/uploads/" + req.file.filename;
    }

    const newAsset = new Asset({
      title,
      category,
      description,
      quantity: Number(quantity) || 1,
      pricePerDay: Number(pricePerDay),
      securityDeposit: Number(securityDeposit),
      location: { city: city || "Patna", address: `${city || "Patna"}, Bihar` },
      images: [imageUrl],
      host: req.session.userId,
      status: "pending_approval",
      isAvailable: true,
    });

    await newAsset.save();
    console.log(`✅ Asset Saved: ${newAsset.title} (Quantity: ${newAsset.quantity})`);
    res.redirect("/host/listings");
  } catch (err) {
    res.status(500).send("Asset Save Error: " + err.message);
  }
});

// EQUIPMENT DETAILS (With Verified Guest Reviews)
router.get("/:id", async (req, res) => {
  const asset = await Asset.findById(req.params.id).populate("host");
  const reviews = await Booking.find({
    asset: req.params.id,
    bookingStatus: "completed",
    "review.comment": { $ne: "" },
  }).sort({ updatedAt: -1 });

  res.render("assets/show.ejs", { asset, reviews });
});

// EDIT EQUIPMENT FORM
router.get("/:id/edit", isHost, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.redirect("/host/listings");
    res.render("assets/edit.ejs", { asset });
  } catch (err) {
    res.status(500).send("Edit Error: " + err.message);
  }
});

// UPDATE EQUIPMENT
router.post("/:id/edit", isHost, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, category, city, pricePerDay, securityDeposit, quantity, driveLink, description } = req.body;

    const newQuantity = Number(quantity) || 1;

    let updateData = {
      title,
      category,
      description,
      quantity: newQuantity,
      pricePerDay: Number(pricePerDay),
      securityDeposit: Number(securityDeposit),
      location: { city: city || "Patna", address: `${city || "Patna"}, Bihar` },
      driveLink: driveLink,
    };

    if (newQuantity > 0) {
      updateData.isAvailable = true;
    }

    if (driveLink) {
      const match = driveLink.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || driveLink.match(/id=([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        updateData.images = [`https://lh3.googleusercontent.com/d/${match[1]}`];
      }
    }

    await Asset.findByIdAndUpdate(id, updateData);
    console.log(`✅ Asset #${id} Updated: New Stock is ${newQuantity} and isAvailable = true`);
    res.redirect("/host/listings");
  } catch (err) {
    res.status(500).send("Update Error: " + err.message);
  }
});

// DELETE EQUIPMENT
router.post("/:id/delete", isHost, async (req, res) => {
  try {
    await Asset.findByIdAndDelete(req.params.id);
    res.redirect("/host/listings");
  } catch (err) {
    res.status(500).send("Delete Error: " + err.message);
  }
});

// TOGGLE LISTING ON/OFF
router.post("/:id/toggle-availability", isHost, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.redirect("/host/listings");
    asset.isAvailable = !asset.isAvailable;
    await asset.save();
    console.log(`🔄 Listing toggled: ${asset.title} -> isAvailable = ${asset.isAvailable}`);
    res.redirect("/host/listings");
  } catch (err) {
    res.status(500).send("Toggle Error: " + err.message);
  }
});

module.exports = router;