import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mic,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Languages,
  Search,
  ClipboardList,
  HelpCircle,
  AlertCircle,
  Volume2
} from "lucide-react";
import VoiceButton from "../components/VoiceButton";
import { useJanswar } from "../context/JanswarContext";
import { parseTrackingSpeech } from "../utils/voiceNlu";

function Home() {
  const navigate = useNavigate();
  const { language, selectedLanguage, speak, aiConfigured } = useJanswar();
  const [voiceError, setVoiceError] = useState("");

  function handleHomeVoice(transcript) {
    setVoiceError("");
    const parsed = parseTrackingSpeech(transcript);

    if (parsed.intent === "latest_status" || parsed.intent === "id") {
      navigate("/track", {
        state: {
          initialVoiceQuery: transcript
        }
      });
      return;
    }

    navigate("/new", {
      state: {
        initialSpeech: transcript
      }
    });
  }

  return (
    <div>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="live-dot"></span>
            VOICE-FIRST CIVIC SERVICES • SPEAK. REPORT. TRACK.
          </div>

          <h1>
            Speak your problem.
            <br />
            <span>Janswar will help.</span>
          </h1>

          <p className="hero-text">
            Report broken streetlights, garbage, potholes, water supply, or drainage issues
            using your own voice in <strong>{selectedLanguage.name} ({selectedLanguage.nativeName})</strong>.
            No complicated forms. Speak instead of typing.
          </p>

          <div className="home-voice-box">
            <VoiceButton
              language={language}
              label="Speak Your Complaint"
              prominent
              onResult={handleHomeVoice}
              onError={setVoiceError}
            />

            <p className="voice-prompt-hint">
              Try saying: “{selectedLanguage.sampleComplaint}” or “What is the status of my complaint?”
            </p>

            {voiceError && (
              <div className="error-box" style={{ marginTop: "14px", marginBottom: 0 }}>
                <AlertCircle size={18} />
                <span>{voiceError}</span>
              </div>
            )}
          </div>

          <div className="hero-actions">
            <Link to="/new" className="primary-button">
              <Mic size={20} />
              Open Guided Assistant
              <ArrowRight size={18} />
            </Link>

            <Link to="/track" className="secondary-button">
              <Search size={18} />
              Track Complaint
            </Link>

            <Link to="/complaints" className="secondary-button">
              <ClipboardList size={18} />
              My Complaints
            </Link>
          </div>

          <div className="language-row">
            <Languages size={17} />
            <span>
              Active language: <strong>{selectedLanguage.name}</strong> ({selectedLanguage.code})
            </span>
            <Link to="/languages" className="inline-link">
              Change language →
            </Link>
            <button
              type="button"
              className="audio-chip"
              onClick={() => speak(selectedLanguage.greeting, language, true)}
              title="Listen to voice greeting"
            >
              <Volume2 size={14} />
              Listen
            </button>
          </div>

          {!aiConfigured && (
            <div className="ai-fallback-note">
              AI key not configured. Using prototype fallback.
            </div>
          )}
        </div>

        <div className="hero-visual">
          <div className="voice-orbit orbit-one"></div>
          <div className="voice-orbit orbit-two"></div>

          <Link to="/new" className="voice-core" aria-label="Start speaking your complaint">
            <Mic size={55} />
          </Link>

          <div className="voice-label">
            <strong>Just speak</strong>
            <span>Speak instead of typing</span>
          </div>
        </div>
      </section>

      <section className="stats">
        <div>
          <strong>5 Languages</strong>
          <span>English • Telugu • Hindi • Kannada • Tamil</span>
        </div>

        <div>
          <strong>Voice-First</strong>
          <span>Speak complaints & hear status aloud</span>
        </div>

        <div>
          <strong>JAN-XXXXXXXX</strong>
          <span>Unique tracking ID for every complaint</span>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <span className="eyebrow">QUICK ACCESS</span>
          <h2>Simple civic services for everyone.</h2>
        </div>

        <div className="feature-grid">
          <Link to="/new" className="feature-card interactive-card">
            <Mic />
            <h3>Speak Your Complaint</h3>
            <p>
              Describe your issue naturally. Janswar detects the category and checks missing details.
            </p>
          </Link>

          <Link to="/track" className="feature-card interactive-card">
            <Search />
            <h3>Voice Status Tracking</h3>
            <p>
              Speak your complaint ID or ask “What is the status of my complaint?” to hear updates.
            </p>
          </Link>

          <Link to="/languages" className="feature-card interactive-card">
            <Languages />
            <h3>Select Language</h3>
            <p>
              Switch anytime between English, Telugu, Hindi, Kannada, and Tamil.
            </p>
          </Link>

          <Link to="/help" className="feature-card interactive-card">
            <HelpCircle />
            <h3>Help & Guide</h3>
            <p>
              Easy examples and microphone tips for elderly and first-time citizens.
            </p>
          </Link>
        </div>
      </section>

      <section className="how-section">
        <div className="section-heading">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>From voice to verified complaint ID.</h2>
        </div>

        <div className="steps">
          <div className="step">
            <span>01</span>
            <h3>Speak Naturally</h3>
            <p>Tap the mic and explain the problem in your preferred Indian language.</p>
          </div>

          <div className="step">
            <span>02</span>
            <h3>Verify & Confirm</h3>
            <p>Janswar detects the category, captures your location, and reads details back to you.</p>
          </div>

          <div className="step">
            <span>03</span>
            <h3>Track Anytime</h3>
            <p>Receive a unique JAN-XXXXXXXX ID and check progress anytime by voice or ID.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
