const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ticketSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    userRole: { type: String, enum: ["guest", "host", "admin"], required: true },
    contractId: { type: String, default: "" }, // Agar kisi specific booking ka dispute ho
    category: {
        type: String,
        enum: [
            "escrow_payment",
            "damage_dispute",
            "handover_pin",
            "account_kyc",
            "general",
        ],
        default: "general",
    },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: {
        type: String,
        enum: ["open", "in_progress", "resolved"],
        default: "open",
    },
    adminReply: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Ticket", ticketSchema);