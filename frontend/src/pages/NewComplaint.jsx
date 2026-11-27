import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  MapPin,
  CheckCircle,
  AlertCircle,
  RotateCcw,
  Send,
  Edit3,
  XCircle,
  Volume2,
  Mic
} from "lucide-react";

import VoiceButton from "../components/VoiceButton";
import { createComplaint } from "../api";
import { SUPPORTED_LANGUAGES, useJanswar } from "../context/JanswarContext";
import {
  CATEGORIES,
  analyzeComplaintSpeech,
  parseConfirmationCommand
} from "../utils/voiceNlu";

function NewComplaint() {
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { language, setLanguage, selectedLanguage, settings, speak } = useJanswar();

  const [description, setDescription] = useState("");
  const [recognizedText, setRecognizedText] = useState("");
  const [speechConfirmed, setSpeechConfirmed] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);

  const [category, setCategory] = useState("");
  const [categoryConfidence, setCategoryConfidence] = useState("none");
  const [needsCategoryConfirm, setNeedsCategoryConfirm] = useState(false);

  const [location, setLocation] = useState(settings.defaultLocation || "");
  const [locationConfirmed, setLocationConfirmed] = useState(
    Boolean(settings.defaultLocation)
  );
  const [duration, setDuration] = useState("");
  const [coordinates, setCoordinates] = useState({
    latitude: null,
    longitude: null
  });

  const [step, setStep] = useState(1); // 1: Speak/Details, 2: Final Confirmation, 3: Success
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  useEffect(() => {
    const initialSpeech = routeLocation.state?.initialSpeech;
    if (initialSpeech) {
      handleComplaintVoice(initialSpeech);
      window.history.replaceState({}, document.title);
    }
  }, []);

  function applyNluAnalysis(text) {
    const analysis = analyzeComplaintSpeech(text);

    if (analysis.isUnclear) {
      setError(analysis.clarificationMessage);
      setMessage("");
      speak(analysis.clarificationMessage, language, true);
      return;
    }

    setError("");
    setRecognizedText(analysis.cleanedText);
    setDescription(analysis.cleanedText);
    setSpeechConfirmed(false);
    setIsEditingText(false);

    setCategoryConfidence(analysis.confidence);

    if (analysis.category) {
      setCategory(analysis.category);
      setNeedsCategoryConfirm(analysis.needsCategoryConfirmation);
    } else {
      setCategory("");
      setNeedsCategoryConfirm(true);
    }

    if (analysis.extractedDuration && !duration) {
      setDuration(analysis.extractedDuration);
    }

    if (analysis.extractedLocation && !location) {
      setLocation(analysis.extractedLocation);
      setLocationConfirmed(false);
    }

    if (analysis.needsCategoryConfirmation) {
      const prompt = `I heard: ${analysis.cleanedText}. I am not completely sure about the category. Please confirm or select the category.`;
      setMessage(
        "Recognized your complaint. Category confidence is low — please verify or choose the category below."
      );
      speak(prompt, language);
    } else if (analysis.missingLocation && !location) {
      const prompt = `I heard your ${analysis.category} complaint. Please tell me the location of the problem.`;
      setMessage(
        `Understood: ${analysis.category} issue. Please speak or enter the location below.`
      );
      speak(prompt, language);
    } else {
      const prompt = `I heard: ${analysis.cleanedText}. Detected category: ${analysis.category}. Please confirm your details.`;
      setMessage(
        `Understood: ${analysis.category} complaint. Please confirm your recognized text and location.`
      );
      speak(prompt, language);
    }
  }

  function handleComplaintVoice(text) {
    applyNluAnalysis(text);
  }

  function handleConfirmRecognizedSpeech() {
    if (!description.trim()) {
      setError("Please speak or type your complaint first.");
      return;
    }
    setSpeechConfirmed(true);
    setIsEditingText(false);
    setError("");
    if (!location.trim()) {
      setMessage("Speech confirmed. Please tell me the location of the problem.");
      speak("Please tell me the location of the problem.", language);
    } else {
      setMessage("Complaint text confirmed.");
    }
  }

  function handleCancelComplaint() {
    resetForm();
    setMessage("Complaint entry cancelled. You can start again anytime.");
    speak("Cancelled.", language);
  }

  function handleLocationVoice(text) {
    const cleaned = (text || "").trim();
    if (cleaned.length < 3) {
      const msg = "I couldn't understand the location clearly. Please repeat your location.";
      setError(msg);
      speak(msg, language, true);
      return;
    }

    setError("");
    setLocation(cleaned);
    setLocationConfirmed(false);
    setMessage(`Detected location: "${cleaned}". Please confirm it is correct.`);
    speak(`I heard the location as ${cleaned}. Please confirm if this is correct.`, language);
  }

  function captureLocation() {
    setError("");

    if (!navigator.geolocation) {
      setError("GPS geolocation is unavailable. Please speak or type your location.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCoordinates({ latitude: lat, longitude: lng });

        const gpsLabel = `GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
        setLocation((prev) => (prev.trim() ? prev : gpsLabel));
        setLocationConfirmed(true);
        setMessage("Device GPS coordinates captured. You can also add a nearby landmark.");
        speak("Device location captured.", language);
      },
      () => {
        setError("Could not access GPS permission. Please speak or type your location.");
      }
    );
  }

  function readSummaryAloud() {
    const summary = `Please confirm your complaint details. Category: ${category}. Location: ${location}. Description: ${description}. Do you want to submit this complaint?`;
    speak(summary, language, true);
  }

  function continueToConfirmation() {
    setError("");

    if (!description.trim() || description.trim().length < 4) {
      const msg = "I couldn't understand that clearly. Please repeat or type your complaint.";
      setError(msg);
      speak(msg, language, true);
      return;
    }

    if (!category) {
      const msg = "Please select or confirm the complaint category before continuing.";
      setError(msg);
      speak(msg, language, true);
      return;
    }

    if (!location.trim()) {
      const msg = "Please tell me the location of the problem.";
      setError(msg);
      speak(msg, language, true);
      return;
    }

    if (!locationConfirmed) {
      setError("Please confirm the detected location by clicking 'Confirm Location' before proceeding.");
      speak("Please confirm your location before continuing.", language, true);
      return;
    }

    setStep(2);
    readSummaryAloud();
  }

  function handleVoiceConfirmation(spoken) {
    const action = parseConfirmationCommand(spoken);
    if (action === "confirm") {
      submitComplaint();
    } else if (action === "edit") {
      setStep(1);
      setMessage("You can now update your complaint details.");
    } else if (action === "repeat") {
      resetForm();
    } else if (action === "cancel") {
      handleCancelComplaint();
    } else {
      const msg = "I couldn't understand that clearly. Please say Yes to submit, Edit to change, or Cancel.";
      setError(msg);
      speak(msg, language, true);
    }
  }

  async function submitComplaint() {
    setSubmitting(true);
    setError("");

    try {
      const result = await createComplaint({
        user_id: settings.userId || "citizen-demo",
        description: description.trim(),
        category,
        location: location.trim(),
        duration: duration.trim(),
        language,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude
      });

      const saved = result.complaint;
      setSubmittedComplaint(saved);
      setStep(3);

      speak(
        `Your complaint has been submitted successfully. Your complaint ID is ${saved.complaint_id}.`,
        language,
        true
      );
    } catch (err) {
      const serverMsg =
        err?.response?.data?.message ||
        "Unable to submit the complaint. Please verify the Janswar backend is running.";
      setError(serverMsg);
      speak("Sorry, there was an error submitting your complaint.", language, true);
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setDescription("");
    setRecognizedText("");
    setSpeechConfirmed(false);
    setIsEditingText(false);
    setCategory("");
    setCategoryConfidence("none");
    setNeedsCategoryConfirm(false);
    setLocation(settings.defaultLocation || "");
    setLocationConfirmed(Boolean(settings.defaultLocation));
    setDuration("");
    setCoordinates({ latitude: null, longitude: null });
    setMessage("");
    setError("");
    setSubmittedComplaint(null);
    setStep(1);
  }

  if (step === 3 && submittedComplaint) {
    const cid = submittedComplaint.complaint_id || submittedComplaint.id;
    return (
      <div className="page-container centered">
        <div className="success-card">
          <div className="success-icon">
            <CheckCircle size={52} />
          </div>

          <span className="eyebrow">COMPLAINT SUBMITTED SUCCESSFULLY</span>

          <h1>Your voice has been recorded.</h1>

          <p>
            Your civic complaint has been saved in the Janswar database under{" "}
            <strong>{submittedComplaint.category}</strong>. Keep this ID to track updates.
          </p>

          <div className="complaint-id-large">{cid}</div>

          <div className="button-row" style={{ justifyContent: "center" }}>
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                speak(
                  `Your complaint has been submitted successfully. Your complaint ID is ${cid}.`,
                  language,
                  true
                )
              }
            >
              <Volume2 size={18} />
              Hear ID Again
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={() => navigate(`/complaint/${cid}`)}
            >
              Track This Complaint
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={resetForm}
            >
              <RotateCcw size={18} />
              Report Another Issue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header inline-header">
        <div>
          <span className="eyebrow">NEW VOICE COMPLAINT</span>
          <h1>Tell us what happened.</h1>
          <p>
            Speak naturally in {selectedLanguage.name} ({selectedLanguage.nativeName}).
            Janswar will ask if anything is unclear or missing.
          </p>
        </div>

        <div className="step-indicator">Step {step} of 2</div>
      </div>

      {error && (
        <div className="error-box" role="alert">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="message-box" role="status">
          <CheckCircle size={20} />
          <span>{message}</span>
        </div>
      )}

      {step === 1 && (
        <div className="complaint-layout">
          <section className="voice-panel">
            <div className="panel-label">01 • CHOOSE YOUR LANGUAGE</div>

            <div className="language-buttons">
              {SUPPORTED_LANGUAGES.map((item) => (
                <button
                  type="button"
                  key={item.name}
                  className={
                    language === item.name
                      ? "language-button active"
                      : "language-button"
                  }
                  onClick={() => setLanguage(item.name)}
                >
                  {item.name} ({item.nativeName})
                </button>
              ))}
            </div>

            <div className="panel-label">02 • SPEAK YOUR COMPLAINT</div>

            <div className="voice-area">
              <VoiceButton
                language={language}
                label="Tap to Speak Complaint"
                prominent
                onResult={handleComplaintVoice}
                onError={(msg) => {
                  setError(msg);
                  speak(msg, language, true);
                }}
              />

              <p>
                Example ({selectedLanguage.name}): “{selectedLanguage.sampleComplaint}”
              </p>
            </div>

            {recognizedText && (
              <div className="recognized-box">
                <div className="recognized-header">
                  <span>RECOGNIZED SPEECH</span>
                  {speechConfirmed && (
                    <span className="confirmed-pill">
                      <CheckCircle size={13} /> Confirmed
                    </span>
                  )}
                </div>

                <p className="recognized-quote">“{description}”</p>

                <div className="recognized-actions">
                  <button
                    type="button"
                    className="mini-action confirm"
                    onClick={handleConfirmRecognizedSpeech}
                  >
                    <CheckCircle size={15} />
                    Confirm
                  </button>

                  <button
                    type="button"
                    className="mini-action"
                    onClick={() => setIsEditingText(true)}
                  >
                    <Edit3 size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="mini-action"
                    onClick={() => {
                      setRecognizedText("");
                      setDescription("");
                      setSpeechConfirmed(false);
                      setMessage("Please tap the microphone and speak again.");
                    }}
                  >
                    <RotateCcw size={15} />
                    Speak Again
                  </button>

                  <button
                    type="button"
                    className="mini-action danger"
                    onClick={handleCancelComplaint}
                  >
                    <XCircle size={15} />
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {(isEditingText || !recognizedText) && (
              <div className="fallback">
                <label htmlFor="complaint-textarea">
                  {recognizedText ? "Edit your complaint text" : "Or type your complaint (typing fallback)"}
                </label>

                <textarea
                  id="complaint-textarea"
                  value={description}
                  onChange={(event) => {
                    const val = event.target.value;
                    setDescription(val);
                    if (val.trim().length >= 5) {
                      const res = analyzeComplaintSpeech(val);
                      if (!res.isUnclear && res.category) {
                        setCategory(res.category);
                        setCategoryConfidence(res.confidence);
                        setNeedsCategoryConfirm(res.needsCategoryConfirmation);
                      }
                    }
                  }}
                  placeholder={`Describe your civic problem in ${selectedLanguage.name}...`}
                  rows={4}
                />
              </div>
            )}
          </section>

          <section className="details-panel">
            <div className="panel-label">03 • VERIFY CATEGORY & LOCATION</div>

            <div className="field-group">
              <div className="field-head">
                <label>Complaint Category *</label>
                {category && (
                  <span
                    className={`confidence-tag ${
                      needsCategoryConfirm ? "uncertain" : "confident"
                    }`}
                  >
                    {needsCategoryConfirm
                      ? "Please confirm category"
                      : `Detected (${categoryConfidence})`}
                  </span>
                )}
              </div>

              {needsCategoryConfirm && (
                <p className="field-warning">
                  Janswar is uncertain about the category. Please tap the correct option below:
                </p>
              )}

              <div className="category-grid">
                {CATEGORIES.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`category-chip ${category === item ? "active" : ""}`}
                    onClick={() => {
                      setCategory(item);
                      setNeedsCategoryConfirm(false);
                      setError("");
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <label>
              How long has this problem existed? (Optional)
              <input
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                placeholder="Example: 3 days"
              />
            </label>

            <div className="field-group">
              <label htmlFor="location-input">Location *</label>
              <div className="input-with-action">
                <input
                  id="location-input"
                  value={location}
                  onChange={(event) => {
                    setLocation(event.target.value);
                    setLocationConfirmed(false);
                  }}
                  placeholder={`Example: ${selectedLanguage.sampleLocation}`}
                />

                <button
                  type="button"
                  className="small-button"
                  onClick={captureLocation}
                  title="Use GPS device location"
                >
                  <MapPin size={18} />
                </button>
              </div>

              <div className="location-voice">
                <VoiceButton
                  language={language}
                  label="Speak Location"
                  compact
                  onResult={handleLocationVoice}
                  onError={setError}
                />
              </div>

              {location.trim() && (
                <div className="location-confirm-bar">
                  <span>
                    Detected location: <strong>{location}</strong>
                  </span>
                  <button
                    type="button"
                    className={`confirm-loc-btn ${locationConfirmed ? "confirmed" : ""}`}
                    onClick={() => {
                      setLocationConfirmed(true);
                      setError("");
                    }}
                  >
                    <CheckCircle size={15} />
                    {locationConfirmed ? "Location Confirmed" : "Confirm Location"}
                  </button>
                </div>
              )}

              {coordinates.latitude !== null && (
                <p className="gps-note">
                  GPS attached: {coordinates.latitude.toFixed(5)},{" "}
                  {coordinates.longitude.toFixed(5)}
                </p>
              )}
            </div>

            <button
              type="button"
              className="primary-button full-width"
              onClick={continueToConfirmation}
            >
              Review & Confirm Details
            </button>
          </section>
        </div>
      )}

      {step === 2 && (
        <section className="confirmation-card">
          <div className="panel-label">FINAL CONFIRMATION</div>

          <h2>Do you want to submit this complaint?</h2>

          <p className="confirmation-help">
            Please listen to or review your details below. Nothing is submitted until you confirm.
          </p>

          <div className="review-grid">
            <div>
              <span>Category</span>
              <strong>{category}</strong>
            </div>

            <div>
              <span>Language</span>
              <strong>
                {language} ({selectedLanguage.code})
              </strong>
            </div>

            <div>
              <span>Duration</span>
              <strong>{duration || "Not specified"}</strong>
            </div>

            <div>
              <span>Location</span>
              <strong>{location}</strong>
            </div>

            <div className="review-description">
              <span>Complaint Description</span>
              <strong>{description}</strong>
            </div>
          </div>

          <div className="voice-confirm-panel">
            <button
              type="button"
              className="secondary-button"
              onClick={readSummaryAloud}
            >
              <Volume2 size={18} />
              Read Details Aloud
            </button>

            <VoiceButton
              language={language}
              label="Say 'Yes' to Submit or 'Edit'"
              compact
              onResult={handleVoiceConfirmation}
              onError={setError}
            />
          </div>

          <div className="button-row" style={{ marginTop: "20px" }}>
            <button
              type="button"
              className="primary-button"
              onClick={submitComplaint}
              disabled={submitting}
            >
              <Send size={18} />
              {submitting ? "Submitting..." : "Confirm & Submit"}
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={() => setStep(1)}
            >
              <Edit3 size={18} />
              Change Details
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={resetForm}
            >
              <Mic size={18} />
              Speak Again
            </button>

            <button
              type="button"
              className="secondary-button danger-outline"
              onClick={handleCancelComplaint}
            >
              <XCircle size={18} />
              Cancel
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default NewComplaint;
