console.log("Loading Job Controller...");

const JobRequest = require("../models/JobRequest");
const Worker = require("../models/Worker");

const createJob = async (req, res) => {
  try {
    if (req.user.role !== "customer") {
      return res.status(403).json({ success: false, message: "Customer account required" });
    }
    const {
      workerId,
      title,
      description,
      address,
      scheduledDate,
    } = req.body;

    if (
      !require("mongoose").isObjectIdOrHexString(workerId) ||
      ![title, description, address].every(value => typeof value === "string") ||
      !title?.trim() ||
      !description?.trim() ||
      !address?.trim() ||
      !scheduledDate
    ) {
      return res.status(400).json({
        success: false,
        message: "All booking fields are required",
      });
    }

    const worker = await Worker.findById(workerId);

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    if (req.user.blockedUsers?.some(id => String(id) === String(worker.user)) ||
        await require("../models/User").exists({ _id: worker.user, blockedUsers: req.user._id })) {
      return res.status(403).json({ success: false, message: "Booking unavailable" });
    }

    if (worker.verificationStatus !== "verified") {
      return res.status(400).json({
        success: false,
        message: "Worker is not verified",
      });
    }

    if (!worker.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Worker is currently unavailable",
      });
    }

    const bookingDate = new Date(scheduledDate);

    if (Number.isNaN(bookingDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid scheduled date",
      });
    }

    if (bookingDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Scheduled date must be in the future",
      });
    }

    // Prevent duplicate pending/accepted booking
    const existingBooking = await JobRequest.findOne({
      customer: req.user._id,
      worker: worker._id,
      status: {
        $in: ["pending", "accepted"],
      },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an active booking with this worker",
      });
    }

    /*
     * Identify the worker skill related to the customer's
     * requested service.
     *
     * Example:
     * Customer enters "House Wiring"
     *
     * Worker skill:
     * category: "Electrician"
     * subcategory: "House Wiring"
     *
     * Stored booking:
     * serviceCategory: "Electrician"
     * serviceType: "House Wiring"
     */

    const requestedService = title.trim().toLowerCase();

    let matchedSkill = null;

    if (Array.isArray(worker.skills)) {
      matchedSkill = worker.skills.find((skill) => {
        const category =
          skill.category?.toLowerCase() || "";

        const subcategory =
          skill.subcategory?.toLowerCase() || "";

        return (
          category.includes(requestedService) ||
          subcategory.includes(requestedService) ||
          requestedService.includes(category) ||
          requestedService.includes(subcategory)
        );
      });
    }

    const serviceCategory =
      matchedSkill?.category || "";

    const serviceType =
      matchedSkill?.subcategory || title.trim();

    const job = await JobRequest.create({
      customer: req.user._id,
      worker: worker._id,

      title: title.trim(),
      description: description.trim(),

      serviceCategory,
      serviceType,

      address: address.trim(),
      scheduledDate: bookingDate,

      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Booking request created successfully",
      job,
    });
  } catch (error) {
    console.error("Create Job Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to create booking request",
    });
  }
};

// Worker: get incoming jobs
const getWorkerJobs = async (req, res) => {
  try {
    const worker = await Worker.findOne({
      user: req.user._id,
    });

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    const jobs = await JobRequest.find({
      worker: worker._id,
    })
      .populate("customer", "name displayName phone")
      .sort({ createdAt: -1 }).lean();

    for (const job of jobs) {
      if (req.user.blockedUsers?.some(id => String(id) === String(job.customer?._id))) {
        job.title = "Blocked customer";
        job.description = "";
        delete job.customer;
        delete job.address;
      } else if (job.status !== "accepted") {
        delete job.address;
        if (job.customer) job.customer = { _id: job.customer._id, displayName: job.customer.displayName };
      }
    }

    return res.json({
      success: true,
      jobs,
    });
  } catch (error) {
    console.error("Get Worker Jobs Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch worker jobs",
    });
  }
};

// Worker: accept pending job
const acceptJob = async (req, res) => {
  try {
    const worker = await Worker.findOne({
      user: req.user._id,
    });

    if (!worker) {
      return res.status(403).json({
        success: false,
        message: "Only workers can accept jobs",
      });
    }

    const job = await JobRequest.findOneAndUpdate({
      _id: req.params.id,
      worker: worker._id,
      status: "pending",
    }, { $set: { status: "accepted" } }, { new: true });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Pending job not found",
      });
    }

    return res.json({
      success: true,
      message: "Job accepted",
      job,
    });
  } catch (error) {
    console.error("Accept Job Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to accept job",
    });
  }
};

// Worker: reject pending job
const rejectJob = async (req, res) => {
  try {
    const worker = await Worker.findOne({
      user: req.user._id,
    });

    if (!worker) {
      return res.status(403).json({
        success: false,
        message: "Only workers can reject jobs",
      });
    }

    const job = await JobRequest.findOneAndUpdate({
      _id: req.params.id,
      worker: worker._id,
      status: "pending",
    }, { $set: { status: "rejected" } }, { new: true });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Pending job not found",
      });
    }

    return res.json({
      success: true,
      message: "Job rejected",
      job: { _id: job._id, status: job.status },
    });
  } catch (error) {
    console.error("Reject Job Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to reject job",
    });
  }
};

// Worker: mark accepted job as completed
const completeJob = async (req, res) => {
  try {
    const worker = await Worker.findOne({
      user: req.user._id,
    });

    if (!worker) {
      return res.status(403).json({
        success: false,
        message: "Only workers can complete jobs",
      });
    }

    const job = await JobRequest.findOneAndUpdate({
      _id: req.params.id,
      worker: worker._id,
      status: "accepted",
    }, { $set: { status: "completed" } }, { new: true });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Accepted job not found",
      });
    }

    return res.json({
      success: true,
      message: "Job marked as completed",
      job,
    });
  } catch (error) {
    console.error("Complete Job Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to complete job",
    });
  }
};

// Customer: cancel pending or accepted booking
const cancelJob = async (req, res) => {
  try {
    const job = await JobRequest.findOneAndUpdate({
      _id: req.params.id,
      customer: req.user._id,
      status: {
        $in: ["pending", "accepted"],
      },
    }, { $set: { status: "cancelled" } }, { new: true });

    if (!job) {
      return res.status(404).json({
        success: false,
        message:
          "Active booking not found or cannot be cancelled",
      });
    }

    return res.json({
      success: true,
      message: "Booking cancelled",
      job,
    });
  } catch (error) {
    console.error("Cancel Job Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking",
    });
  }
};

// Customer: booking history
const getCustomerJobs = async (req, res) => {
  try {
    const jobs = await JobRequest.find({
      customer: req.user._id,
    })
      .populate({
        path: "worker",
        select:
          "fullName skills hourlyRate profilePhoto reputationScore verificationStatus",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    console.error("Get Customer Jobs Error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bookings",
    });
  }
};

module.exports = {
  createJob,
  getWorkerJobs,
  getCustomerJobs,
  acceptJob,
  rejectJob,
  completeJob,
  cancelJob,
};