import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, LoaderCircle, CheckCircle2, Sparkles } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "../context/JanswarContext";

function VoiceButton({
  language = "English",
  label = "Tap to Speak",
  onResult,
  onError,
  onStatusChange,
  compact = false,
  prominent = false
}) {
  // idle | listening | processing | understood
  const [voiceState, setVoiceState] = useState("idle");
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupported(Boolean(SpeechRecognition));

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup abort errors
        }
      }
    };
  }, []);

  function updateState(next) {
    setVoiceState(next);
    onStatusChange?.(next);
  }

  function stopListening() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        updateState("idle");
      }
    }
  }

  function startListening() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSupported(false);
      onError?.(
        "Voice recognition is not supported in this browser. Please use Chrome or Edge, or type below."
      );
      return;
    }

    if (voiceState === "listening") {
      stopListening();
      return;
    }

    const langObj =
      SUPPORTED_LANGUAGES.find((item) => item.name === language) ||
      SUPPORTED_LANGUAGES[0];

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = langObj.code;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 3;

    let gotResult = false;

    recognition.onstart = () => {
      updateState("listening");
    };

    recognition.onspeechend = () => {
      if (!gotResult) {
        updateState("processing");
      }
    };

    recognition.onresult = (event) => {
      gotResult = true;
      updateState("processing");

      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
      const confidence = event.results?.[0]?.[0]?.confidence;

      if (!transcript) {
        updateState("idle");
        onError?.("I couldn't understand that clearly. Please repeat your complaint.");
        return;
      }

      updateState("understood");
      onResult?.(transcript, { confidence, languageCode: langObj.code });

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        updateState("idle");
      }, 1500);
    };

    recognition.onerror = (event) => {
      updateState("idle");

      if (event.error === "no-speech") {
        onError?.("I could not hear any speech. Please speak clearly and try again.");
      } else if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        onError?.(
          "Microphone permission was denied. Please allow microphone access in your browser or use the typing option below."
        );
      } else if (event.error === "audio-capture") {
        onError?.(
          "No microphone was detected. Please connect a microphone or type below."
        );
      } else if (event.error === "network") {
        onError?.(
          "Voice service encountered a network issue. Please try again or type below."
        );
      } else if (event.error !== "aborted") {
        onError?.(
          "I couldn't understand that clearly. Please repeat or type below."
        );
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (!gotResult) {
        updateState("idle");
      }
    };

    try {
      recognition.start();
    } catch {
      updateState("idle");
      onError?.("Unable to start microphone. Please try again.");
    }
  }

  if (!supported) {
    return (
      <div className="voice-not-supported" role="alert">
        <MicOff size={18} />
        <span>
          Browser voice recognition is unavailable here. Please use Chrome/Edge for voice, or type in the box below.
        </span>
      </div>
    );
  }

  const stateClass =
    voiceState === "listening"
      ? "listening"
      : voiceState === "processing"
      ? "processing"
      : voiceState === "understood"
      ? "understood"
      : "";

  return (
    <div className="voice-button-wrap">
      <button
        type="button"
        className={`voice-button ${stateClass} ${compact ? "compact" : ""} ${
          prominent ? "prominent" : ""
        }`}
        onClick={startListening}
        aria-live="polite"
      >
        {voiceState === "listening" && (
          <>
            <LoaderCircle className="spin" size={prominent ? 28 : 22} />
            <span>Listening... (Tap to stop)</span>
          </>
        )}
        {voiceState === "processing" && (
          <>
            <Sparkles className="pulse-icon" size={prominent ? 28 : 22} />
            <span>Processing...</span>
          </>
        )}
        {voiceState === "understood" && (
          <>
            <CheckCircle2 size={prominent ? 28 : 22} />
            <span>Understood...</span>
          </>
        )}
        {voiceState === "idle" && (
          <>
            <Mic size={prominent ? 28 : 22} />
            <span>{label}</span>
          </>
        )}
      </button>

      {voiceState !== "idle" && (
        <div className="voice-state-bar" role="status" aria-live="polite">
          <span className={`state-pill ${voiceState === "listening" ? "active" : ""}`}>
            1. Listening...
          </span>
          <span className={`state-pill ${voiceState === "processing" ? "active" : ""}`}>
            2. Processing...
          </span>
          <span className={`state-pill ${voiceState === "understood" ? "active" : ""}`}>
            3. Understood...
          </span>
        </div>
      )}
    </div>
  );
}

export default VoiceButton;
