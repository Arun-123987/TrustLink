const mongoose = require("mongoose");
const { ObjectId } = mongoose.Schema.Types;

const schema = new mongoose.Schema({
  reporter: { type: ObjectId, ref: "User", required: true },
  author: { type: ObjectId, ref: "User", required: true },
  kind: { type: String, enum: ["worker", "review", "job"], required: true },
  contentId: { type: ObjectId, required: true },
  resolvedAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ reporter: 1, kind: 1, contentId: 1 }, { unique: true });
module.exports = mongoose.model("Report", schema);
