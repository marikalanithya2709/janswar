import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, AlertCircle, Volume2, ArrowRight } from "lucide-react";

import VoiceButton from "../components/VoiceButton";
import { getComplaint, getComplaints } from "../api";
import { useJanswar } from "../context/JanswarContext";
import { parseTrackingSpeech } from "../utils/voiceNlu";

function TrackComplaint() {
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { language, speak } = useJanswar();

  const [id, setId] = useState("");
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getComplaints()
      .then((res) => {
        setRecentComplaints((res.complaints || []).slice(0, 4));
      })
      .catch(() => {
        // Ignore silent preload failures
      });
  }, []);

  useEffect(() => {
    const initialVoice = routeLocation.state?.initialVoiceQuery;
    if (initialVoice) {
      handleVoiceResult(initialVoice);
      window.history.replaceState({}, document.title);
    }
  }, []);

  async function searchComplaint(value = id, speakStatus = false) {
    const complaintId = value.trim().toUpperCase();

    if (!complaintId) {
      const msg = "Please enter or speak your complaint ID.";
      setError(msg);
      speak(msg, language, true);
      return;
    }

    setLoading(true);
    setError("");
    setStatusMessage("");

    try {
      const result = await getComplaint(complaintId);
      const found = result.complaint;
      if (speakStatus) {
        speak(
          `Your complaint ${found.complaint_id} is currently ${found.status}.`,
          language,
          true
        );
      }
      navigate(`/complaint/${found.complaint_id}`, {
        state: { autoSpeak: true }
      });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Complaint not found. Please check your complaint ID and try again.";
      setError(msg);
      speak(msg, language, true);
    } finally {
      setLoading(false);
    }
  }

  async function lookupLatestComplaint() {
    setLoading(true);
    setError("");
    setStatusMessage("");

    try {
      const res = await getComplaints();
      const list = res.complaints || [];
      if (list.length === 0) {
        const msg = "No complaints found yet. Please submit a complaint first.";
        setError(msg);
        speak(msg, language, true);
        return;
      }

      const latest = list[0];
      const msg = `Your latest complaint ${latest.complaint_id} (${latest.category}) is currently ${latest.status}.`;
      setStatusMessage(msg);
      speak(msg, language, true);
      navigate(`/complaint/${latest.complaint_id}`, {
        state: { autoSpeak: true }
      });
    } catch {
      const msg = "Unable to connect to the Janswar backend to check your complaint status.";
      setError(msg);
      speak(msg, language, true);
    } finally {
      setLoading(false);
    }
  }

  function handleVoiceResult(text) {
    const parsed = parseTrackingSpeech(text);

    if (parsed.intent === "id" && parsed.complaintId) {
      setId(parsed.complaintId);
      searchComplaint(parsed.complaintId, true);
      return;
    }

    if (parsed.intent === "latest_status") {
      lookupLatestComplaint();
      return;
    }

    if (parsed.complaintId) {
      setId(parsed.complaintId);
      searchComplaint(parsed.complaintId, true);
    } else {
      const msg =
        "I couldn't understand that clearly. Say your complaint ID like JAN A1B2C3D4, or ask: What is the status of my complaint?";
      setError(msg);
      speak(msg, language, true);
    }
  }

  return (
    <div className="page-container narrow">
      <div className="page-header">
        <span className="eyebrow">TRACK COMPLAINT</span>
        <h1>Where is your complaint now?</h1>
        <p>
          Speak your complaint ID, ask “What is the status of my complaint?”, or enter your ID below.
        </p>
      </div>

      {error && (
        <div className="error-box" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div className="message-box" role="status">
          <Volume2 size={18} />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="track-card">
        <div className="voice-track">
          <VoiceButton
            language={language}
            label="Ask Status or Speak Complaint ID"
            prominent
            onResult={handleVoiceResult}
            onError={setError}
          />
        </div>

        <p className="hint">
          Say: “What is the status of my complaint?” or “JAN A1B2C3D4”
        </p>

        <div className="or-divider">
          <span>OR TYPE COMPLAINT ID</span>
        </div>

        <label htmlFor="track-id-input">
          Complaint ID
          <input
            id="track-id-input"
            value={id}
            onChange={(event) => setId(event.target.value.toUpperCase())}
            placeholder="Example: JAN-A1B2C3D4"
          />
        </label>

        <button
          type="button"
          className="primary-button full-width"
          onClick={() => searchComplaint(id, true)}
          disabled={loading}
        >
          <Search size={18} />
          {loading ? "Checking status..." : "Track & Hear Status"}
        </button>

        {recentComplaints.length > 0 && (
          <div className="recent-chips-box">
            <span className="recent-label">Recent complaints in database:</span>
            <div className="recent-chips">
              {recentComplaints.map((c) => (
                <Link
                  key={c.complaint_id}
                  to={`/complaint/${c.complaint_id}`}
                  className="recent-chip"
                >
                  <span>{c.complaint_id}</span>
                  <small>{c.status}</small>
                  <ArrowRight size={13} />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TrackComplaint;
