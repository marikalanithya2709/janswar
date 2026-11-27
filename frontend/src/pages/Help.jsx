import {
  Mic,
  ShieldCheck,
  AlertTriangle,
  Languages,
  MapPin,
  Search
} from "lucide-react";
import { SUPPORTED_LANGUAGES } from "../context/JanswarContext";

function Help() {
  return (
    <div className="page-container narrow">
      <div className="page-header">
        <span className="eyebrow">HELP & GUIDE</span>
        <h1>Using Janswar is simple.</h1>
        <p>
          Designed so any citizen can report civic issues by speaking naturally — no typing required.
        </p>
      </div>

      <div className="help-list">
        <div className="help-card">
          <Mic />
          <div>
            <h3>1. Speak naturally</h3>
            <p>
              Tap the large microphone button and say your problem, such as: “The streetlight near
              my house has not been working for three days.”
            </p>
          </div>
        </div>

        <div className="help-card">
          <Languages />
          <div>
            <h3>2. Choose your Indian language</h3>
            <p>
              Select English (en-IN), Telugu (te-IN), Hindi (hi-IN), Kannada (kn-IN), or Tamil (ta-IN)
              anytime from the Language Selection page.
            </p>
          </div>
        </div>

        <div className="help-card">
          <MapPin />
          <div>
            <h3>3. Share your location</h3>
            <p>
              Speak a landmark like “Near RTC bus stand, Chittoor”, type it, or tap the GPS icon to
              attach coordinates. Janswar always asks you to confirm before submitting.
            </p>
          </div>
        </div>

        <div className="help-card">
          <ShieldCheck />
          <div>
            <h3>4. Confirm before submission</h3>
            <p>
              Janswar reads your complaint details back aloud and waits for your confirmation before
              creating your JAN-XXXXXXXX complaint ID.
            </p>
          </div>
        </div>

        <div className="help-card">
          <Search />
          <div>
            <h3>5. Track status by voice</h3>
            <p>
              On the Track page, speak your complaint ID or ask “What is the status of my complaint?”
              to hear the current progress aloud.
            </p>
          </div>
        </div>

        <div className="help-card">
          <AlertTriangle />
          <div>
            <h3>If voice is unclear or unavailable</h3>
            <p>
              Janswar never guesses missing details. If background noise affects recognition, tap
              “Speak Again” or use the built-in typing fallback.
            </p>
          </div>
        </div>
      </div>

      <div className="note-card" style={{ marginTop: "24px" }}>
        <strong>Sample voice phrases by language</strong>
        <ul className="sample-list">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <li key={lang.name}>
              <strong>
                {lang.name} ({lang.code}):
              </strong>{" "}
              “{lang.sampleComplaint}”
            </li>
          ))}
        </ul>
      </div>

      <div className="note-card">
        <strong>Prototype note</strong>
        <p>
          Janswar uses the browser Web Speech API for the hackathon prototype, so speech recognition
          accuracy depends on browser support (Chrome/Edge recommended), microphone quality, accent,
          language pack support, and ambient noise.
        </p>
      </div>
    </div>
  );
}

export default Help;
