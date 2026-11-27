export const CATEGORIES = [
  "Streetlight",
  "Garbage",
  "Pothole / Road",
  "Water Supply",
  "Drainage",
  "Other"
];

const CATEGORY_RULES = [
  {
    category: "Streetlight",
    keywords: [
      "streetlight",
      "street light",
      "lamp",
      "light",
      "bulb",
      "pole",
      "dark",
      "no light",
      "batti",
      "bijli",
      "deepam",
      "vilakku",
      "వీధి దీపం",
      "దీపం",
      "లైట్",
      "बत्ती",
      "स्ट्रीट लाइट",
      "ಬೀದಿ ದೀಪ",
      "ದೀಪ",
      "தெரு விளக்கு",
      "விளக்கு"
    ]
  },
  {
    category: "Garbage",
    keywords: [
      "garbage",
      "waste",
      "trash",
      "rubbish",
      "dustbin",
      "bin",
      "dump",
      "smell",
      "kachra",
      "kooda",
      "chetha",
      "kasa",
      "kuppai",
      "చెత్త",
      "कचरा",
      "कूड़ा",
      "ಕಸ",
      "குப்பை"
    ]
  },
  {
    category: "Pothole / Road",
    keywords: [
      "pothole",
      "pot hole",
      "road",
      "crater",
      "broken road",
      "damaged road",
      "tar",
      "asphalt",
      "footpath",
      "gadda",
      "sadak",
      "guntha",
      "gundi",
      "pallam",
      "రోడ్డు",
      "గుంత",
      "गड्ढा",
      "सड़क",
      "ರಸ್ತೆ",
      "ಗುಂಡಿ",
      "சாலை",
      "பள்ளம்"
    ]
  },
  {
    category: "Water Supply",
    keywords: [
      "water",
      "tap",
      "drinking water",
      "pipe leak",
      "no supply",
      "water supply",
      "paani",
      "pani",
      "nal",
      "neeru",
      "neellu",
      "thanni",
      "నీరు",
      "నీళ్ళు",
      "पानी",
      "जल",
      "ನೀರು",
      "தண்ணீர்"
    ]
  },
  {
    category: "Drainage",
    keywords: [
      "drain",
      "drainage",
      "sewage",
      "sewer",
      "gutter",
      "overflow",
      "manhole",
      "clogged",
      "naala",
      "nala",
      "naali",
      "mori",
      "saakkadai",
      "డ్రైనేజీ",
      "మురుగు",
      "नाला",
      "सीवर",
      "ಚರಂಡಿ",
      "சாக்கடை"
    ]
  }
];

const UNCLEAR_PHRASES = new Set([
  "hello",
  "hi",
  "hey",
  "test",
  "testing",
  "ok",
  "okay",
  "hmm",
  "uh",
  "um",
  "ah"
]);

/**
 * Analyze recognized speech text using rule-based NLU with confidence scoring.
 * Never invents missing information; flags uncertainty explicitly.
 */
export function analyzeComplaintSpeech(rawText) {
  const text = (rawText || "").trim();
  const normalized = text.toLowerCase();

  const words = normalized.split(/\s+/).filter(Boolean);
  if (!text || text.length < 4 || (words.length <= 1 && UNCLEAR_PHRASES.has(normalized))) {
    return {
      isUnclear: true,
      cleanedText: text,
      category: "",
      confidence: "none",
      needsCategoryConfirmation: true,
      extractedLocation: "",
      extractedDuration: "",
      missingLocation: true,
      clarificationMessage:
        "I couldn't understand that clearly. Please repeat your complaint."
    };
  }

  let bestCategory = "";
  let bestScore = 0;
  let matchedKeywords = [];

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    const hits = [];
    for (const keyword of rule.keywords) {
      if (normalized.includes(keyword.toLowerCase())) {
        score += keyword.includes(" ") ? 2 : 1;
        hits.push(keyword);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.category;
      matchedKeywords = hits;
    }
  }

  const confidence =
    bestScore >= 2 ? "high" : bestScore === 1 ? "medium" : "low";

  // Extract approximate duration if spoken naturally
  let extractedDuration = "";
  const durationMatch = text.match(
    /(?:for|since|from|past|last)\s+(\d+\s+(?:day|days|week|weeks|month|months|hour|hours)|yesterday|today|three days|two days|one week)/i
  );
  if (durationMatch) {
    extractedDuration = durationMatch[1].trim();
  }

  // Extract possible location only when explicitly introduced by a location preposition
  let extractedLocation = "";
  const locationMatch = text.match(
    /\b(?:near|at|opposite|behind|beside|in front of)\s+([^.,;!?]{3,65})/i
  );
  if (locationMatch) {
    const cleanedTarget = locationMatch[1]
      .replace(/\s+(?:has|have|is|are|was|were|not|since|from|for)\b.*$/i, "")
      .trim();
    const candidate = locationMatch[0]
      .replace(/\s+(?:has|have|is|are|was|were|not|since|from|for)\b.*$/i, "")
      .trim();
    const isVagueHome = /^(?:my\s+house|our\s+house|the\s+house|house|my\s+home|home)$/i.test(
      cleanedTarget
    );
    if (candidate.length >= 4 && !isVagueHome) {
      extractedLocation = candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  const needsCategoryConfirmation = confidence !== "high";
  const missingLocation = !extractedLocation;

  return {
    isUnclear: false,
    cleanedText: text,
    category: bestCategory,
    confidence,
    matchedKeywords,
    needsCategoryConfirmation,
    extractedLocation,
    extractedDuration,
    missingLocation,
    clarificationMessage: needsCategoryConfirmation
      ? "I am not completely certain about the category. Please confirm or choose the correct category."
      : missingLocation
      ? "Please tell me the location of the problem."
      : ""
  };
}

/**
 * Parse spoken input on the Track Complaint page.
 * Handles both explicit IDs ("JAN A1B2C3D4") and natural questions
 * ("What is the status of my complaint?").
 */
export function parseTrackingSpeech(rawText) {
  const text = (rawText || "").trim();
  const normalized = text.toUpperCase();

  // Check for "JAN ..." pattern even with spaces or spoken "dash"
  const compact = normalized
    .replace(/\bDASH\b|\bHYPHEN\b/g, "-")
    .replace(/[^A-Z0-9-]/g, "");

  const idMatch = compact.match(/JAN-?([A-Z0-9]{4,12})/);
  if (idMatch) {
    return {
      intent: "id",
      complaintId: `JAN-${idMatch[1]}`,
      rawText: text
    };
  }

  const lower = text.toLowerCase();
  if (
    lower.includes("status") ||
    lower.includes("my complaint") ||
    lower.includes("latest") ||
    lower.includes("last complaint") ||
    lower.includes("where is") ||
    lower.includes("स्थिति") ||
    lower.includes("స్థితి") ||
    lower.includes("நிலை") ||
    lower.includes("ಸ್ಥಿತಿ")
  ) {
    return {
      intent: "latest_status",
      complaintId: "",
      rawText: text
    };
  }

  return {
    intent: "unknown",
    complaintId: normalized.replace(/\s+/g, ""),
    rawText: text
  };
}

/**
 * Parse yes/no/edit/repeat/cancel confirmation voice commands.
 */
export function parseConfirmationCommand(rawText) {
  const text = (rawText || "").trim().toLowerCase();
  if (!text) return "unknown";

  if (
    /\b(yes|confirm|submit|send|correct|right|ok|okay|haan|ji|avunu|houdu|aam)\b/.test(
      text
    )
  ) {
    return "confirm";
  }
  if (/\b(change|edit|modify|update|no|wrong)\b/.test(text)) {
    return "edit";
  }
  if (/\b(repeat|again|retry|re-record)\b/.test(text)) {
    return "repeat";
  }
  if (/\b(cancel|stop|abort|exit)\b/.test(text)) {
    return "cancel";
  }
  return "unknown";
}
