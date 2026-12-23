const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const app = express();

app.use(express.json());

app.use(cors());

app.use(helmet());

// Exclude query strings containing coordinates.
app.use(morgan(":method :status :response-time ms"));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
  })
);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TrustLink API is running",
  });
});

module.exports = app;