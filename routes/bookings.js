const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking.js");
const Asset = require("../models/Assets.js");
const User = require("../models/User.js");
const { isGuest, isHost } = require("../middleware/auth.js");
const upload = require("../config/multer.js");

// NEW BOOKING PAGE (Guest)
router.get("/new", isGuest, async (req, res) => {
  const guestUser = await User.findById(req.session.userId);

  if (guestUser && guestUser.kycStatus !== "verified") {
    guestUser.kycStatus = "verified";
    guestUser.trustScore = 100;
    await guestUser.save();
  }

  const asset = await Asset.findById(req.query.assetId);
  res.render("bookings/new.ejs", { asset });
});

// GUEST INSTANT BOOKING (Auto-confirmed, Stock Deducted & Direct Escrow Checkout)
router.post("/", isGuest, async (req, res) => {
  try {
    const targetAsset = await Asset.findById(req.body.assetId);
    if (!targetAsset) return res.redirect("/assets");

    const bookingQty = Number(req.body.quantity) || 1;

    if ((Number(targetAsset.quantity) || 0) < bookingQty || targetAsset.isAvailable === false) {
      return res.send("<script>alert('Sorry, this equipment is currently out of stock or does not have enough quantity!'); window.history.back();</script>");
    }

    const days = Math.ceil((new Date(req.body.endDate) - new Date(req.body.startDate)) / (1000 * 60 * 60 * 24)) || 1;

    const rentalAmount = Number(req.body.dailyRate) * days * bookingQty;
    const deposit = (Number(req.body.securityDeposit) || 0) * bookingQty;
    const totalPaid = rentalAmount + deposit + 199;

    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const guestUser = await User.findById(req.session.userId);

    let assignedHost = targetAsset.host;
    if (!assignedHost) {
      const defaultHost = await User.findOne({ role: "host" });
      if (defaultHost) {
        assignedHost = defaultHost._id;
        targetAsset.host = defaultHost._id;
        await targetAsset.save();
      }
    }

    const remainingQty = Math.max(0, (Number(targetAsset.quantity) || 1) - bookingQty);
    targetAsset.quantity = remainingQty;
    if (remainingQty <= 0) {
      targetAsset.isAvailable = false;
    }
    await targetAsset.save();

    const newBooking = new Booking({
      ...req.body,
      asset: targetAsset._id,
      assetTitle: targetAsset.title,
      host: assignedHost,
      guest: req.session.userId,
      guestName: guestUser ? guestUser.name : "Guest User",
      totalDays: days,
      quantity: bookingQty,
      dailyRate: Number(req.body.dailyRate),
      rentalAmount,
      securityDeposit: deposit,
      platformFee: 199,
      totalPaid,
      escrowStatus: "unpaid",
      bookingStatus: "accepted_by_host",
      handoverOtp: generatedOtp,
    });

    await newBooking.save();
    console.log(`✅ Instant Booking Created for ${bookingQty} unit(s) of ${targetAsset.title} -> Redirecting to Escrow Checkout`);

    res.redirect("/bookings/" + newBooking._id + "/pay");
  } catch (err) {
    res.status(500).send("Booking Error: " + err.message);
  }
});

// ESCROW CHECKOUT PAGE (Guest)
router.get("/:id/pay", isGuest, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.redirect("/guest/dashboard");
    res.render("bookings/pay.ejs", { booking });
  } catch (err) {
    res.status(500).send("Payment Page Error: " + err.message);
  }
});

// LOCK ESCROW & GENERATE PIN (Guest)
router.post("/:id/pay-escrow", isGuest, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();

    booking.escrowStatus = "held_in_escrow";
    booking.bookingStatus = "paid_escrow_locked";
    booking.handoverOtp = generatedPin;
    await booking.save();

    console.log("✅ Escrow Locked. Handover PIN Generated:", generatedPin);
    res.redirect("/guest/dashboard");
  } catch (err) {
    res.status(500).send("Payment Error: " + err.message);
  }
});

// ACCEPT BOOKING & DEDUCT STOCK (Host)
router.post("/:id/accept", isHost, async (req, res) => {
  try {
    const acceptedBooking = await Booking.findById(req.params.id);
    if (!acceptedBooking) return res.redirect("/host/dashboard");

    acceptedBooking.bookingStatus = "accepted_by_host";
    await acceptedBooking.save();

    const asset = await Asset.findById(acceptedBooking.asset);
    if (asset) {
      const bookedQty = Number(acceptedBooking.quantity) || 1;
      const currentQty = Number(asset.quantity) || 1;

      const remainingQty = Math.max(0, currentQty - bookedQty);
      asset.quantity = remainingQty;

      if (remainingQty <= 0) {
        asset.isAvailable = false;
      }

      await asset.save();
      console.log(`📉 Stock Reduced for ${asset.title}: Was ${currentQty}, Now Remaining is ${remainingQty}`);

      if (remainingQty <= 0) {
        const conflictingBookings = await Booking.find({
          _id: { $ne: acceptedBooking._id },
          asset: asset._id,
          bookingStatus: "pending_host_approval",
        });

        for (let conflict of conflictingBookings) {
          conflict.bookingStatus = "rejected_by_host";
          conflict.rejectionReason = "Item became out of stock / booked by another renter.";
          await conflict.save();
          console.log(`⚠️ Auto-Rejected conflicting booking #${conflict._id} due to zero stock!`);
        }
      }
    }

    res.redirect("/host/dashboard");
  } catch (err) {
    res.status(500).send("Accept Error: " + err.message);
  }
});

// REJECT BOOKING & RESTORE STOCK IF NEEDED (Host)
router.post("/:id/reject", isHost, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (booking) {
      if (booking.bookingStatus === "accepted_by_host") {
        const asset = await Asset.findById(booking.asset);
        if (asset) {
          asset.quantity = (asset.quantity || 0) + (Number(booking.quantity) || 1);
          asset.isAvailable = true;
          await asset.save();
          console.log(`📈 Stock Restored on Reject: ${asset.title} new quantity is ${asset.quantity}`);
        }
      }
      booking.bookingStatus = "rejected_by_host";
      booking.rejectionReason = "Host declined the booking request.";
      await booking.save();
    }
    res.redirect("/host/dashboard");
  } catch (err) {
    res.status(500).send("Reject Error: " + err.message);
  }
});

// HANDOVER PIN CHECK + BEFORE-USE PHOTO (Host)
router.post("/:id/handover-photo", isHost, upload.single("photoFile"), async (req, res) => {
  try {
    const { enteredPin } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!enteredPin || enteredPin.trim() !== booking.handoverOtp.trim()) {
      return res.send("<script>alert('❌ Galat Handover PIN! Kripya Guest se unka 4-digit Secret PIN maang kar daalein.'); window.history.back();</script>");
    }

    let imageUrl = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800";
    if (req.file) {
      imageUrl = req.file.path && req.file.path.startsWith("http")
        ? req.file.path
        : "/uploads/" + req.file.filename;
    }

    booking.bookingStatus = "asset_handed_over";
    booking.beforeUsePhotos.push(imageUrl);
    await booking.save();

    console.log("✅ Handover PIN Verified & Custody Transferred:", req.params.id);
    res.redirect("/host/track/" + req.params.id);
  } catch (err) {
    res.status(500).send("Handover Error: " + err.message);
  }
});

// RETURN AFTER-USE PHOTO + PASS INSPECTION OR REPORT DAMAGE TO ADMIN (Host)
router.post("/:id/return-inspect", isHost, upload.single("photoFile"), async (req, res) => {
  try {
    const { inspectionResult, conditionNote, estimatedDamageCost } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.redirect("/host/dashboard");

    let imageUrl = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800";
    if (req.file) {
      imageUrl = req.file.path && req.file.path.startsWith("http")
        ? req.file.path
        : "/uploads/" + req.file.filename;
    }

    booking.afterUsePhotos.push(imageUrl);

    if (inspectionResult === "damaged") {
      booking.bookingStatus = "damage_reported";
      booking.escrowStatus = "disputed";
      booking.inspectionStatus = {
        isPassed: false,
        damageReported: true,
        conditionNote: (conditionNote || "Damage reported by host during return inspection.").trim(),
        estimatedDamageCost: Math.max(0, Number(estimatedDamageCost) || 0),
      };
      console.log(`⚠️ Damage Reported for Booking #${req.params.id} (Est. ₹${booking.inspectionStatus.estimatedDamageCost})`);
    } else {
      booking.bookingStatus = "return_inspection_passed";
      booking.inspectionStatus = {
        isPassed: true,
        damageReported: false,
        conditionNote: (conditionNote || "Received in good condition.").trim(),
        estimatedDamageCost: 0,
      };
      console.log("✅ After-Use Photo Uploaded & Inspection Passed for Booking:", req.params.id);
    }

    await booking.save();
    res.redirect("/host/track/" + req.params.id);
  } catch (err) {
    res.status(500).send("Inspection Error: " + err.message);
  }
});

// GUEST CANCEL BOOKING (Before Escrow Payment -> Restores Stock)
router.post("/:id/cancel", isGuest, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, guest: req.session.userId });
    if (!booking) return res.redirect("/guest/dashboard");

    if (
      booking.bookingStatus === "pending_host_approval" ||
      booking.bookingStatus === "accepted_by_host"
    ) {
      if (booking.bookingStatus === "accepted_by_host" && booking.asset) {
        const asset = await Asset.findById(booking.asset);
        if (asset) {
          asset.quantity = (Number(asset.quantity) || 0) + (Number(booking.quantity) || 1);
          asset.isAvailable = true;
          await asset.save();
          console.log(`📈 Stock Restored on Guest Cancel: ${asset.title} -> ${asset.quantity}`);
        }
      }

      booking.bookingStatus = "cancelled";
      await booking.save();
    }

    res.redirect("/guest/dashboard");
  } catch (err) {
    res.status(500).send("Cancel Error: " + err.message);
  }
});

// GUEST SUBMIT RATING & REVIEW + AUTO-UPDATE PRODUCT RATING
router.post("/:id/review", isGuest, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const booking = await Booking.findOne({ _id: req.params.id, guest: req.session.userId });
    if (!booking || booking.bookingStatus !== "completed") {
      return res.redirect("/guest/dashboard");
    }

    booking.review = {
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: (comment || "").trim(),
    };
    await booking.save();

    // Automatically recalculate & update Asset averageRating
    const reviewedBookings = await Booking.find({
      asset: booking.asset,
      bookingStatus: "completed",
      "review.comment": { $ne: "" },
    });

    if (reviewedBookings.length > 0) {
      const totalStars = reviewedBookings.reduce((sum, b) => sum + (b.review.rating || 5), 0);
      const avg = Number((totalStars / reviewedBookings.length).toFixed(1));
      await Asset.findByIdAndUpdate(booking.asset, {
        averageRating: avg,
        reviewCount: reviewedBookings.length,
      });
      console.log(`⭐ Asset Rating Updated: ${avg}/5 (${reviewedBookings.length} reviews)`);
    }

    res.redirect("/guest/dashboard");
  } catch (err) {
    res.status(500).send("Review Error: " + err.message);
  }
});

module.exports = router;