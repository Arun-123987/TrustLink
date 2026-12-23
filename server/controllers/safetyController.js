const { isObjectIdOrHexString } = require("mongoose");
const User = require("../models/User");
const Worker = require("../models/Worker");
const Review = require("../models/Review");
const Job = require("../models/JobRequest");
const Report = require("../models/Report");

// Resolve the author on the server. Only the assigned worker can report a booking.
async function authorFor(kind, id, user) {
  if (kind === "worker") return (await Worker.findById(id))?.user;
  if (kind === "review") return (await Review.findById(id))?.customer;
  const worker = await Worker.findOne({ user });
  if (!worker) return null;
  return (await Job.findOne({ _id: id, worker: worker._id }))?.customer;
}

async function safetyAction(req, res) {
  const { kind, contentId, action } = req.body || {};
  if (!["worker", "review", "job"].includes(kind) || !isObjectIdOrHexString(contentId) ||
      !["report", "block"].includes(action)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  const reporter = req.user._id;
  const author = await authorFor(kind, contentId, reporter);
  if (!author || String(reporter) === String(author)) {
    return res.status(404).json({ message: "Content unavailable or belongs to you" });
  }
  if (action === "block") {
    await User.updateOne({ _id: reporter }, { $addToSet: { blockedUsers: author } });
  } else {
    await Report.updateOne({ reporter, kind, contentId },
      { $set: { author, resolvedAt: null } }, { upsert: true });
  }
  res.json({ success: true });
}

module.exports = { safetyAction };
