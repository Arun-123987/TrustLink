const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");

const {
  selectRole,
} = require("../controllers/userController");

router.post("/safety", auth, require("../controllers/safetyController").safetyAction);

router.put("/role", auth, selectRole);

// Queues manual processing. Acknowledgement does not mean erasure.
router.post("/deletion-request", auth, async (req, res) => {
  const User = require("../models/User");
  await User.updateOne(
    { _id: req.user._id, deletionRequestedAt: null },
    { $set: { deletionRequestedAt: new Date() } }
  );
  res.status(202).json({ success: true });
});

module.exports = router;