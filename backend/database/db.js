import sqlite3 from "sqlite3";
import { open } from "sqlite";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDirectory = path.resolve(__dirname, "../data");

if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const dbPath = path.join(dataDirectory, "janswar.db");

let db;

/**
 * Initialize SQLite database and ensure required tables exist.
 * Database file persists at backend/data/janswar.db across server restarts.
 */
export async function initDatabase() {
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  await db.exec("PRAGMA foreign_keys = ON;");

  await db.exec(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id TEXT UNIQUE NOT NULL,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      location TEXT NOT NULL,
      language TEXT NOT NULL,
      duration TEXT DEFAULT '',
      latitude REAL,
      longitude REAL,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Submitted'
    );

    CREATE TABLE IF NOT EXISTS complaint_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT DEFAULT '',
      changed_at TEXT NOT NULL,
      FOREIGN KEY (complaint_id) REFERENCES complaints(complaint_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_complaint_id
      ON complaints(complaint_id);

    CREATE INDEX IF NOT EXISTS idx_history_complaint_id
      ON complaint_history(complaint_id);
  `);

  console.log(`Janswar SQLite database initialized at ${dbPath}`);
}

export function getDatabase() {
  if (!db) {
    throw new Error("Database has not been initialized.");
  }
  return db;
}

/**
 * Normalize a complaint database row and attach its history timeline.
 */
export function formatComplaint(row, history = []) {
  if (!row) return null;

  return {
    record_id: row.id,
    id: row.complaint_id,
    complaint_id: row.complaint_id,
    user_id: row.user_id,
    userId: row.user_id,
    category: row.category,
    description: row.description,
    location: row.location,
    language: row.language,
    duration: row.duration || "",
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    created_at: row.created_at,
    createdAt: row.created_at,
    status: row.status,
    history: history.map((entry) => ({
      id: entry.id,
      complaint_id: entry.complaint_id,
      status: entry.status,
      note: entry.note || "",
      changed_at: entry.changed_at,
      changedAt: entry.changed_at
    }))
  };
}
