const validateWorkerRegistration = (req, res, next) => {
  const {
    fullName,
    skills,
    experience,
    hourlyRate,
    serviceRadius,
    location,
  } = req.body || {};

  const point = location?.coordinates;
  if (location?.type !== "Point" || !Array.isArray(point) || point.length !== 2 ||
      !point.every(Number.isFinite) || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90) {
    return res.status(400).json({ success: false, message: "Capture a valid location" });
  }

  if (typeof fullName !== "string" || fullName.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Full name is required",
    });
  }

  if (!Array.isArray(skills) || !skills.length || skills.some(s => typeof s?.category !== "string" || !s.category.trim())) {
    return res.status(400).json({
      success: false,
      message: "At least one skill is required",
    });
  }

  if (skills.length > 5) {
    return res.status(400).json({
      success: false,
      message: "Maximum 5 skills allowed",
    });
  }

  if (!Number.isFinite(experience) || experience < 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid experience",
    });
  }

  if (
    !hourlyRate ||
    !Number.isFinite(hourlyRate.min) || hourlyRate.min < 0 ||
    !Number.isFinite(hourlyRate.max)
  ) {
    return res.status(400).json({
      success: false,
      message: "Hourly rate is required",
    });
  }

  if (hourlyRate.min > hourlyRate.max) {
    return res.status(400).json({
      success: false,
      message: "Minimum rate cannot exceed maximum rate",
    });
  }

  if (!Number.isFinite(serviceRadius) || serviceRadius <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid service radius",
    });
  }

  next();
};

module.exports = validateWorkerRegistration;