import { useState } from "react";
import { CheckCircle, Volume2, User } from "lucide-react";
import { SUPPORTED_LANGUAGES, useJanswar } from "../context/JanswarContext";

function ProfileSettings() {
  const { settings, updateSettings, speak } = useJanswar();
  const [savedNotice, setSavedNotice] = useState(false);

  function handleChange(partial) {
    updateSettings(partial);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  return (
    <div className="page-container narrow">
      <div className="page-header">
        <span className="eyebrow">PROFILE & ACCESSIBILITY SETTINGS</span>
        <h1>Customize Janswar for your comfort.</h1>
        <p>
          Configure voice readback speed, larger text for easier reading, and your default citizen profile.
        </p>
      </div>

      {savedNotice && (
        <div className="message-box">
          <CheckCircle size={18} />
          <span>Settings saved locally.</span>
        </div>
      )}

      <div className="track-card">
        <div className="panel-label">
          <User size={13} style={{ verticalAlign: "middle", marginRight: "6px" }} />
          CITIZEN PROFILE
        </div>

        <label>
          Citizen Name
          <input
            value={settings.citizenName}
            onChange={(e) => handleChange({ citizenName: e.target.value })}
            placeholder="Your name"
          />
        </label>

        <label>
          Citizen User ID (used to store complaints)
          <input
            value={settings.userId}
            onChange={(e) => handleChange({ userId: e.target.value })}
            placeholder="citizen-demo"
          />
        </label>

        <label>
          Preferred Language
          <select
            value={settings.language}
            onChange={(e) => handleChange({ language: e.target.value })}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.name} value={lang.name}>
                {lang.name} ({lang.nativeName}) — {lang.code}
              </option>
            ))}
          </select>
        </label>

        <label>
          Default Neighbourhood / Town (Optional)
          <input
            value={settings.defaultLocation}
            onChange={(e) => handleChange({ defaultLocation: e.target.value })}
            placeholder="Example: Near RTC bus stand, Chittoor"
          />
        </label>

        <div className="panel-label" style={{ marginTop: "24px" }}>
          VOICE & ACCESSIBILITY
        </div>

        <div className="toggle-row">
          <div>
            <strong>Voice Feedback (Text-to-Speech)</strong>
            <p>Read prompts, detected details, and complaint IDs aloud.</p>
          </div>
          <button
            type="button"
            className={`language-button ${settings.voiceFeedback ? "active" : ""}`}
            onClick={() => handleChange({ voiceFeedback: !settings.voiceFeedback })}
          >
            {settings.voiceFeedback ? "Enabled" : "Muted"}
          </button>
        </div>

        <div className="toggle-row">
          <div>
            <strong>Speech Speed</strong>
            <p>Slower voice output is easier for elderly users to follow.</p>
          </div>
          <div className="button-row">
            <button
              type="button"
              className={`language-button ${settings.speechRate <= 0.85 ? "active" : ""}`}
              onClick={() => handleChange({ speechRate: 0.8 })}
            >
              Slow
            </button>
            <button
              type="button"
              className={`language-button ${settings.speechRate > 0.85 ? "active" : ""}`}
              onClick={() => handleChange({ speechRate: 0.95 })}
            >
              Normal
            </button>
          </div>
        </div>

        <div className="toggle-row">
          <div>
            <strong>Large Text Mode</strong>
            <p>Increases font size across all screens for better readability.</p>
          </div>
          <button
            type="button"
            className={`language-button ${settings.largeText ? "active" : ""}`}
            onClick={() => handleChange({ largeText: !settings.largeText })}
          >
            {settings.largeText ? "Large Text On" : "Standard"}
          </button>
        </div>

        <button
          type="button"
          className="secondary-button full-width"
          style={{ marginTop: "18px" }}
          onClick={() =>
            speak(
              "Voice feedback is working clearly at your selected speed.",
              settings.language,
              true
            )
          }
        >
          <Volume2 size={18} />
          Test Voice Output
        </button>
      </div>
    </div>
  );
}

export default ProfileSettings;
