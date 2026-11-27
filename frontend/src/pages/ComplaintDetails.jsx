import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  MapPin,
  Volume2,
  RefreshCw
} from "lucide-react";

import { getComplaint, updateComplaintStatus } from "../api";
import { useJanswar } from "../context/JanswarContext";

const STATUSES = ["Submitted", "Assigned", "In Progress", "Resolved"];

function ComplaintDetails() {
  const { id } = useParams();
  const routeLocation = useLocation();
  const { language, speak } = useJanswar();

  const [complaint, setComplaint] = useState(null);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [statusNote, setStatusNote] = useState("");

  async function loadComplaint(shouldAutoSpeak = false) {
    try {
      const result = await getComplaint(id);
      setComplaint(result.complaint);
      setError("");

      if (shouldAutoSpeak && result.complaint) {
        const c = result.complaint;
        speak(
          `Your complaint ${c.complaint_id} is currently ${c.status}. Category: ${c.category}. Location: ${c.location}.`,
          language,
          true
        );
      }
    } catch (err) {
      setError(
        err?.response?.data?.message || "Complaint could not be found."
      );
    }
  }

  useEffect(() => {
    const autoSpeak = Boolean(routeLocation.state?.autoSpeak);
    loadComplaint(autoSpeak);
  }, [id]);

  async function handleStatusChange(nextStatus) {
    if (!complaint) return;
    setUpdating(true);
    setError("");
    try {
      const result = await updateComplaintStatus(
        complaint.complaint_id,
        nextStatus,
        statusNote.trim() || undefined
      );
      setComplaint(result.complaint);
      setStatusNote("");
      speak(
        `Complaint ${result.complaint.complaint_id} status updated to ${nextStatus}.`,
        language,
        true
      );
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to update complaint status."
      );
    } finally {
      setUpdating(false);
    }
  }

  function speakCurrentStatus() {
    if (!complaint) return;
    speak(
      `Your complaint ${complaint.complaint_id} is currently ${complaint.status}. Reported issue: ${complaint.category} at ${complaint.location}.`,
      language,
      true
    );
  }

  if (error && !complaint) {
    return (
      <div className="page-container narrow">
        <div className="error-box">{error}</div>
        <Link to="/track" className="secondary-button">
          Back to Track
        </Link>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="page-container centered">
        <div className="loader"></div>
        Loading complaint...
      </div>
    );
  }

  const currentIndex = STATUSES.indexOf(complaint.status);
  const createdAt = complaint.created_at || complaint.createdAt;
  const history = complaint.history || [];

  return (
    <div className="page-container">
      <Link to="/track" className="back-link">
        <ArrowLeft size={17} />
        Back to Track
      </Link>

      {error && <div className="error-box">{error}</div>}

      <div className="details-header">
        <div>
          <span className="eyebrow">COMPLAINT DETAILS</span>
          <h1>{complaint.complaint_id}</h1>
          <p>Submitted on {new Date(createdAt).toLocaleString()}</p>
        </div>

        <div className="button-row">
          <button
            type="button"
            className="primary-button"
            onClick={speakCurrentStatus}
          >
            <Volume2 size={18} />
            Hear Status Aloud
          </button>

          <span
            className={`status status-${complaint.status
              .toLowerCase()
              .replaceAll(" ", "-")}`}
          >
            {complaint.status}
          </span>
        </div>
      </div>

      <section className="timeline-card">
        <h2>Complaint Progress</h2>

        <div className="timeline">
          {STATUSES.map((status, index) => {
            const completed = index <= currentIndex;
            const historyEntry = history.find((h) => h.status === status);

            return (
              <div
                className={`timeline-item ${completed ? "completed" : ""}`}
                key={status}
              >
                <div className="timeline-icon">
                  {completed ? <CheckCircle size={20} /> : <Clock size={20} />}
                </div>

                <div>
                  <strong>{status}</strong>
                  <p>
                    {historyEntry?.note ||
                      (status === "Submitted" && "Your complaint has been received.") ||
                      (status === "Assigned" &&
                        "The complaint has been assigned to a civic department.") ||
                      (status === "In Progress" &&
                        "The responsible team is working on the issue.") ||
                      (status === "Resolved" &&
                        "The reported civic issue has been marked resolved.")}
                  </p>
                  {historyEntry && (
                    <span className="history-time">
                      {new Date(historyEntry.changed_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {history.length > 0 && (
        <section className="timeline-card" style={{ marginTop: "15px" }}>
          <h2>Status History Log</h2>
          <div className="history-log-list">
            {history.map((entry) => (
              <div key={entry.id} className="history-log-row">
                <span
                  className={`status status-${entry.status
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {entry.status}
                </span>
                <span className="history-note">{entry.note}</span>
                <span className="history-time">
                  {new Date(entry.changed_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="info-grid">
        <div className="info-card">
          <span>Category</span>
          <strong>{complaint.category}</strong>
        </div>

        <div className="info-card">
          <span>Language</span>
          <strong>{complaint.language}</strong>
        </div>

        <div className="info-card">
          <span>Duration</span>
          <strong>{complaint.duration || "Not specified"}</strong>
        </div>

        <div className="info-card">
          <span>Location</span>
          <strong>
            <MapPin size={16} />
            {complaint.location}
          </strong>
          {complaint.latitude !== null && complaint.longitude !== null && (
            <small className="gps-note">
              GPS: {Number(complaint.latitude).toFixed(5)},{" "}
              {Number(complaint.longitude).toFixed(5)}
            </small>
          )}
        </div>
      </section>

      <section className="description-card">
        <span>WHAT YOU REPORTED</span>
        <p>{complaint.description}</p>
      </section>

      <section className="demo-admin-card">
        <div className="panel-label">
          HACKATHON DEMO • SIMULATE DEPARTMENT STATUS UPDATE
        </div>
        <p className="confirmation-help">
          Update the status below to demonstrate live database persistence and status history tracking.
        </p>

        <input
          className="demo-note-input"
          value={statusNote}
          onChange={(e) => setStatusNote(e.target.value)}
          placeholder="Optional officer note (e.g., Electrical team dispatched)"
        />

        <div className="button-row" style={{ marginTop: "12px" }}>
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              disabled={updating || complaint.status === status}
              className={
                complaint.status === status
                  ? "language-button active"
                  : "secondary-button"
              }
              onClick={() => handleStatusChange(status)}
            >
              <RefreshCw size={14} />
              Mark {status}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default ComplaintDetails;
