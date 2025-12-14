const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("."));

// Simple request logger for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

const DB_FILE = path.join(__dirname, "data", "students.json");

// For quick debugging during development: keep last POST payload in memory
let lastPostPayload = null;

// Ensure data directory exists
if (!fs.existsSync(path.join(__dirname, "data"))) {
  fs.mkdirSync(path.join(__dirname, "data"));
}

// Initialize database file if it doesn't exist
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([]));
}

// Helper to read database
function readDB() {
  try {
    const data = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Failed to read DB file, returning empty array:", err);
    // attempt to repair an invalid DB file by overwriting with empty array
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify([]));
    } catch (e) {
      console.error("Failed to repair DB file:", e);
    }
    return [];
  }
}

// Helper to write database
function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Failed to write DB file:", err);
    throw err;
  }
}

// Get all students
app.get("/api/students", (req, res) => {
  const students = readDB();
  res.json(students);
});

// Search students
app.get("/api/students/search/:query", (req, res) => {
  const query = req.params.query.toLowerCase();
  const students = readDB();
  const filtered = students.filter((s) => s.name.toLowerCase().includes(query));
  res.json(filtered);
});

// Get single student by key
app.get("/api/students/:key", (req, res) => {
  const students = readDB();
  const student = students.find((s) => s.key === req.params.key);
  if (student) {
    res.json(student);
  } else {
    res.status(404).json({ error: "Student not found" });
  }
});

// Save or update student record
app.post("/api/students", (req, res) => {
  try {
    const newRecord = req.body || {};
    // store raw payload for debugging
    lastPostPayload = newRecord;
    console.log("POST /api/students payload:", JSON.stringify(newRecord));
    const students = readDB();

    // normalize counts and offenses so server logic won't throw
    newRecord.counts = newRecord.counts || {};
    newRecord.counts.minor = Number(newRecord.counts.minor) || 0;
    newRecord.counts.major = Number(newRecord.counts.major) || 0;
    newRecord.counts.serious = Number(newRecord.counts.serious) || 0;

    newRecord.offenses = newRecord.offenses || {};
    newRecord.offenses.minor = Array.isArray(newRecord.offenses.minor)
      ? newRecord.offenses.minor
      : [];
    newRecord.offenses.major = Array.isArray(newRecord.offenses.major)
      ? newRecord.offenses.major
      : [];
    newRecord.offenses.serious = Array.isArray(newRecord.offenses.serious)
      ? newRecord.offenses.serious
      : [];

    // ensure key exists; if client didn't provide one, try to generate from name|lrn
    if (!newRecord.key) {
      const namePart = (newRecord.name || "").toString().trim();
      const lrnPart = (newRecord.lrn || "").toString().trim();
      const genKey = (namePart + "|" + lrnPart).toLowerCase();
      if (genKey === "|") {
        return res
          .status(400)
          .json({ error: "Record must include a key or name/lrn" });
      }
      newRecord.key = genKey;
      // update lastPostPayload too so debug endpoint shows the generated key
      lastPostPayload = newRecord;
    }

    let existing = students.find((s) => s.key === newRecord.key);

    if (existing) {
      // Update existing record safely
      existing.counts = existing.counts || { minor: 0, major: 0, serious: 0 };
      existing.counts.minor =
        (existing.counts.minor || 0) + (newRecord.counts.minor || 0);
      existing.counts.major =
        (existing.counts.major || 0) + (newRecord.counts.major || 0);
      existing.counts.serious =
        (existing.counts.serious || 0) + (newRecord.counts.serious || 0);

      existing.offenses = existing.offenses || {
        minor: [],
        major: [],
        serious: [],
      };
      existing.offenses.minor = existing.offenses.minor.concat(
        newRecord.offenses.minor || []
      );
      existing.offenses.major = existing.offenses.major.concat(
        newRecord.offenses.major || []
      );
      existing.offenses.serious = existing.offenses.serious.concat(
        newRecord.offenses.serious || []
      );

      existing.anecdotal = newRecord.anecdotal || existing.anecdotal;
      existing.name = newRecord.name || existing.name;
      existing.grade = newRecord.grade || existing.grade;
      existing.gender = newRecord.gender || existing.gender;
      existing.lrn = newRecord.lrn || existing.lrn;
      existing.parent = newRecord.parent || existing.parent;
      existing.guardian = newRecord.guardian || existing.guardian;
      existing.address = newRecord.address || existing.address;
      existing.adviser = newRecord.adviser || existing.adviser;
    } else {
      // Add new student, ensure required structure
      const toAdd = Object.assign({}, newRecord);
      toAdd.counts = toAdd.counts || { minor: 0, major: 0, serious: 0 };
      toAdd.offenses = toAdd.offenses || { minor: [], major: [], serious: [] };
      students.push(toAdd);
    }

    writeDB(students);
    // return saved record for client debugging
    return res.json({
      success: true,
      message: "Record saved successfully",
      saved: newRecord,
    });
  } catch (err) {
    console.error("Error handling POST /api/students:", err);
    return res.status(500).json({ error: "Failed to save record" });
  }
});

// Debug endpoints (dev only)
app.get("/api/debug/db", (req, res) => {
  try {
    const students = readDB();
    res.json({ ok: true, count: students.length, students });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

app.get("/api/debug/last", (req, res) => {
  res.json({ ok: true, lastPostPayload });
});

// Delete student record
app.delete("/api/students/:key", (req, res) => {
  const students = readDB();
  const filtered = students.filter((s) => s.key !== req.params.key);
  writeDB(filtered);
  res.json({ success: true, message: "Record deleted successfully" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
