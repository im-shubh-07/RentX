const mongoose = require("mongoose");
const Booking = require("./models/Booking.js");

mongoose.connect("mongodb://127.0.0.1:27017/rentx_db").then(async () => {
    await Booking.deleteMany({});
    console.log("✅ Saara Booking data delete ho gaya!");
    process.exit();
});