import { createContext, useContext, useEffect, useState } from "react";
import { checkHealth } from "../api";

export const SUPPORTED_LANGUAGES = [
  {
    name: "English",
    nativeName: "English",
    code: "en-IN",
    greeting: "Hello, I am Janswar. Tap the microphone and speak your civic complaint.",
    sampleComplaint: "The streetlight near my house has not been working for three days.",
    sampleLocation: "Near RTC bus stand, Chittoor"
  },
  {
    name: "Telugu",
    nativeName: "తెలుగు",
    code: "te-IN",
    greeting: "నమస్కారం, నేను జన్‌స్వర్. దయచేసి మీ సమస్యను మాట్లాడి చెప్పండి.",
    sampleComplaint: "మా ఇంటి దగ్గర వీధి దీపం మూడు రోజులుగా వెలగడం లేదు.",
    sampleLocation: "ఆర్టీసీ బస్ స్టాండ్ దగ్గర, చిత్తూరు"
  },
  {
    name: "Hindi",
    nativeName: "हिन्दी",
    code: "hi-IN",
    greeting: "नमस्ते, मैं जनस्वर हूँ। कृपया अपनी नागरिक समस्या बोलकर बताएं।",
    sampleComplaint: "मेरे घर के पास स्ट्रीट लाइट तीन दिन से खराब है।",
    sampleLocation: "आरटीसी बस स्टैंड के पास, चित्तूर"
  },
  {
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    code: "kn-IN",
    greeting: "ನಮಸ್ಕಾರ, ನಾನು ಜನ್‌ಸ್ವರ್. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಮಾತನಾಡಿ ಹೇಳಿ.",
    sampleComplaint: "ನಮ್ಮ ಮನೆಯ ಹತ್ತಿರ ಬೀದಿ ದೀಪ ಮೂರು ದಿನಗಳಿಂದ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ.",
    sampleLocation: "ಆರ್‌ಟಿಸಿ ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರ, ಚಿತ್ತೂರು"
  },
  {
    name: "Tamil",
    nativeName: "தமிழ்",
    code: "ta-IN",
    greeting: "வணக்கம், நான் ஜன்ஸ்வர். உங்கள் புகாரை மைக் மூலம் சொல்லுங்கள்.",
    sampleComplaint: "எங்கள் வீட்டின் அருகே தெரு விளக்கு மூன்று நாட்களாக எரியவில்லை.",
    sampleLocation: "ஆர்டிசி பேருந்து நிலையம் அருகில், சித்தூர்"
  }
];

const STORAGE_KEY = "janswar_settings_v1";

const DEFAULT_SETTINGS = {
  language: "English",
  userId: "citizen-demo",
  citizenName: "Citizen User",
  defaultLocation: "",
  voiceFeedback: true,
  speechRate: 0.9,
  largeText: false
};

const JanswarContext = createContext(null);

export function JanswarProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore invalid localStorage state
    }
    return DEFAULT_SETTINGS;
  });

  const [aiConfigured, setAiConfigured] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }

    if (settings.largeText) {
      document.body.classList.add("large-text");
    } else {
      document.body.classList.remove("large-text");
    }
  }, [settings]);

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((res) => {
        if (!active) return;
        setAiConfigured(Boolean(res?.aiConfigured));
        setBackendStatus("connected");
      })
      .catch(() => {
        if (!active) return;
        setBackendStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedLanguage =
    SUPPORTED_LANGUAGES.find((item) => item.name === settings.language) ||
    SUPPORTED_LANGUAGES[0];

  function updateSettings(partial) {
    setSettings((prev) => ({ ...prev, ...partial }));
  }

  function setLanguage(languageName) {
    const valid = SUPPORTED_LANGUAGES.some((item) => item.name === languageName);
    if (valid) {
      updateSettings({ language: languageName });
    }
  }

  function speak(text, languageOverride, force = false) {
    if (!text || typeof window === "undefined" || !window.speechSynthesis) {
      return;
    }
    if (!force && !settings.voiceFeedback) {
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const langObj =
        SUPPORTED_LANGUAGES.find((item) => item.name === languageOverride) ||
        selectedLanguage;
      utterance.lang = langObj.code;
      utterance.rate = settings.speechRate || 0.9;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis errors must never break flow
    }
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  return (
    <JanswarContext.Provider
      value={{
        settings,
        updateSettings,
        language: selectedLanguage.name,
        selectedLanguage,
        setLanguage,
        speak,
        stopSpeaking,
        aiConfigured,
        backendStatus
      }}
    >
      {children}
    </JanswarContext.Provider>
  );
}

export function useJanswar() {
  const ctx = useContext(JanswarContext);
  if (!ctx) {
    throw new Error("useJanswar must be used inside JanswarProvider");
  }
  return ctx;
}
