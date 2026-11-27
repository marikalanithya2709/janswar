import express from "express";
import { v4 as uuidv4 } from "uuid";
import { getDatabase, formatComplaint } from "../database/db.js";

const router = express.Router();

export const ALLOWED_CATEGORIES = [
  "Streetlight",
  "Garbage",
  "Pothole / Road",
  "Water Supply",
  "Drainage",
  "Other"
];

export const ALLOWED_LANGUAGES = [
  "English",
  "Telugu",
  "Hindi",
  "Kannada",
  "Tamil"
];

// Map locale codes to language names for API flexibility
const LANGUAGE_LOCALE_MAP = {
  "en-IN": "English",
  "en-US": "English",
  "en": "English",
  "te-IN": "Telugu",
  "te": "Telugu",
  "hi-IN": "Hindi",
  "hi": "Hindi",
  "kn-IN": "Kannada",
  "kn": "Kannada",
  "ta-IN": "Tamil",
  "ta": "Tamil"
};

function normalizeLanguage(raw) {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (ALLOWED_LANGUAGES.includes(trimmed)) return trimmed;
  return LANGUAGE_LOCALE_MAP[trimmed] || "";
}

export const ALLOWED_STATUSES = [
  "Submitted",
  "Assigned",
  "In Progress",
  "Resolved"
];

const STATUS_DEFAULT_NOTES = {
  Submitted: "Complaint registered and queued for civic review.",
  Assigned: "Complaint assigned to the concerned municipal department.",
  "In Progress": "Field team is actively working to resolve the issue.",
  Resolved: "Civic issue has been resolved and verified."
};

const COMPLAINT_ID_REGEX = /^JAN-[A-Z0-9]{4,12}$/;

function generateComplaintId() {
  return `JAN-${uuidv4().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function normalizeCategory(rawCategory) {
  if (!rawCategory || typeof rawCategory !== "string") {
    return null;
  }
  const trimmed = rawCategory.trim();
  if (trimmed === "Pothole") {
    return "Pothole / Road";
  }
  return ALLOWED_CATEGORIES.includes(trimmed) ? trimmed : null;
}

function validateCoordinate(value, min, max, label) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    return { valid: false, error: `${label} must be a valid coordinate between ${min} and ${max}.` };
  }
  return { valid: true, value: num };
}

function validateCreatePayload(body) {
  if (!body || typeof body !== "object") {
    return { error: "Request body must be a JSON object." };
  }

  const description = typeof body.description === "string" ? body.description.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const language = normalizeLanguage(body.language);
  const duration = typeof body.duration === "string" ? body.duration.trim().slice(0, 100) : "";
  const userIdRaw = body.user_id ?? body.userId ?? "citizen-demo";
  const userId = typeof userIdRaw === "string" && userIdRaw.trim()
    ? userIdRaw.trim().slice(0, 64)
    : "citizen-demo";

  if (description.length < 3 || description.length > 2000) {
    return { error: "Complaint description must be between 3 and 2000 characters." };
  }

  if (location.length < 2 || location.length > 300) {
    return { error: "Location is required and must be between 2 and 300 characters." };
  }

  if (!ALLOWED_LANGUAGES.includes(language)) {
    return {
      error: `Language must be one of: ${ALLOWED_LANGUAGES.join(", ")}.`
    };
  }

  const category = normalizeCategory(body.category);
  if (!category) {
    return {
      error: `Category must be one of: ${ALLOWED_CATEGORIES.join(", ")}.`
    };
  }

  const latCheck = validateCoordinate(body.latitude, -90, 90, "Latitude");
  if (!latCheck.valid) return { error: latCheck.error };

  const lngCheck = validateCoordinate(body.longitude, -180, 180, "Longitude");
  if (!lngCheck.valid) return { error: lngCheck.error };

  return {
    data: {
      userId,
      category,
      description,
      location,
      language,
      duration,
      latitude: latCheck.value,
      longitude: lngCheck.value
    }
  };
}

function normalizeIdParam(rawId) {
  if (typeof rawId !== "string") return "";
  return rawId.trim().toUpperCase();
}

router.post("/", async (req, res) => {
  try {
    const validation = validateCreatePayload(req.body);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error
      });
    }

    const { data } = validation;
    const db = getDatabase();
    const complaintId = generateComplaintId();
    const createdAt = new Date().toISOString();

    await db.exec("BEGIN TRANSACTION");
    try {
      await db.run(
        `
        INSERT INTO complaints (
          complaint_id,
          user_id,
          category,
          description,
          location,
          language,
          duration,
          latitude,
          longitude,
          created_at,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          complaintId,
          data.userId,
          data.category,
          data.description,
          data.location,
          data.language,
          data.duration,
          data.latitude,
          data.longitude,
          createdAt,
          "Submitted"
        ]
      );

      await db.run(
        `
        INSERT INTO complaint_history (complaint_id, status, note, changed_at)
        VALUES (?, ?, ?, ?)
        `,
        [
          complaintId,
          "Submitted",
          STATUS_DEFAULT_NOTES.Submitted,
          createdAt
        ]
      );

      await db.exec("COMMIT");
    } catch (txError) {
      await db.exec("ROLLBACK");
      throw txError;
    }

    const row = await db.get(
      "SELECT * FROM complaints WHERE complaint_id = ?",
      [complaintId]
    );
    const history = await db.all(
      "SELECT * FROM complaint_history WHERE complaint_id = ? ORDER BY datetime(changed_at) ASC, id ASC",
      [complaintId]
    );

    const complaint = formatComplaint(row, history);

    return res.status(201).json({
      success: true,
      message: "Complaint submitted successfully.",
      complaint
    });
  } catch (error) {
    console.error("Create complaint error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to save complaint to database."
    });
  }
});

router.get("/", async (req, res) => {
  try {
    const db = getDatabase();
    const conditions = [];
    const params = [];

    if (typeof req.query.userId === "string" && req.query.userId.trim()) {
      conditions.push("user_id = ?");
      params.push(req.query.userId.trim());
    }

    if (typeof req.query.status === "string" && req.query.status.trim()) {
      if (!ALLOWED_STATUSES.includes(req.query.status.trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter."
        });
      }
      conditions.push("status = ?");
      params.push(req.query.status.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await db.all(
      `SELECT * FROM complaints ${whereClause} ORDER BY datetime(created_at) DESC, id DESC`,
      params
    );

    const complaints = rows.map((row) => formatComplaint(row));

    return res.json({
      success: true,
      count: complaints.length,
      complaints
    });
  } catch (error) {
    console.error("List complaints error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve complaints."
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const complaintId = normalizeIdParam(req.params.id);
    if (!COMPLAINT_ID_REGEX.test(complaintId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID format. Expected format like JAN-A1B2C3D4."
      });
    }

    const db = getDatabase();
    const row = await db.get(
      "SELECT * FROM complaints WHERE complaint_id = ?",
      [complaintId]
    );

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found."
      });
    }

    const history = await db.all(
      "SELECT * FROM complaint_history WHERE complaint_id = ? ORDER BY datetime(changed_at) ASC, id ASC",
      [complaintId]
    );

    return res.json({
      success: true,
      complaint: formatComplaint(row, history)
    });
  } catch (error) {
    console.error("Get complaint error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve complaint."
    });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const complaintId = normalizeIdParam(req.params.id);
    if (!COMPLAINT_ID_REGEX.test(complaintId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID format."
      });
    }

    const status = typeof req.body?.status === "string" ? req.body.status.trim() : "";
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ALLOWED_STATUSES.join(", ")}.`
      });
    }

    const customNote =
      typeof req.body?.note === "string" && req.body.note.trim()
        ? req.body.note.trim().slice(0, 300)
        : STATUS_DEFAULT_NOTES[status];

    const db = getDatabase();
    const existing = await db.get(
      "SELECT * FROM complaints WHERE complaint_id = ?",
      [complaintId]
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found."
      });
    }

    const changedAt = new Date().toISOString();

    await db.exec("BEGIN TRANSACTION");
    try {
      await db.run(
        "UPDATE complaints SET status = ? WHERE complaint_id = ?",
        [status, complaintId]
      );

      await db.run(
        "INSERT INTO complaint_history (complaint_id, status, note, changed_at) VALUES (?, ?, ?, ?)",
        [complaintId, status, customNote, changedAt]
      );

      await db.exec("COMMIT");
    } catch (txError) {
      await db.exec("ROLLBACK");
      throw txError;
    }

    const updatedRow = await db.get(
      "SELECT * FROM complaints WHERE complaint_id = ?",
      [complaintId]
    );
    const history = await db.all(
      "SELECT * FROM complaint_history WHERE complaint_id = ? ORDER BY datetime(changed_at) ASC, id ASC",
      [complaintId]
    );

    return res.json({
      success: true,
      message: `Complaint status updated to ${status}.`,
      complaint: formatComplaint(updatedRow, history)
    });
  } catch (error) {
    console.error("Update status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update complaint status."
    });
  }
});

export default router;
