const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  getDashboard,
  getPendingWorkers,
  verifyWorker,
  rejectWorker,
} = require("../controllers/adminController");

router.get("/dashboard", auth, admin, getDashboard);

router.get(
  "/workers/pending",
  auth,
  admin,
  getPendingWorkers
);

router.patch(
  "/workers/:id/verify",
  auth,
  admin,
  verifyWorker
);

router.patch(
  "/workers/:id/reject",
  auth,
  admin,
  rejectWorker
);

router.get("/deletion-requests", auth, admin, async (req, res) => {
  const User = require("../models/User");
  const requests = await User.find({ deletionRequestedAt: { $ne: null } })
    .select("deletionRequestedAt role").sort({ deletionRequestedAt: 1 });
  res.json({ success: true, requests });
});

router.get("/reports", auth, admin, async (req, res) => {
  const reports = await require("../models/Report").find({ resolvedAt: null }).sort({ createdAt: 1 });
  res.json({ success: true, reports });
});

module.exports = router;