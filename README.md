# Janswar – Voice-First Civic Services

**Tagline:** *Speak. Report. Track.*
**Live Demo:** https://marikalanithya2709.github.io/janswar/

Janswar is a working full-stack prototype for a **Voice-First Civic Complaint Assistant** built for Indian citizens—including elderly users, rural/semi-urban residents, and people uncomfortable typing long forms.

---

## Problem

Reporting civic issues (broken streetlights, garbage overflow, potholes, water supply disruptions, and drainage problems) often requires navigating complicated government portals, finding the right department, and typing long descriptions.

## Solution

Janswar puts **voice first**: citizens simply tap the microphone and speak naturally in their preferred Indian language. Janswar converts speech to text, detects the complaint category, asks for any missing details (such as location), reads the summary back aloud for confirmation, stores the complaint in SQLite, and provides a unique tracking ID (`JAN-XXXXXXXX`) with voice status updates.

---

## Key Features

- **Voice-First Complaint Filing**: Browser Web Speech API speech-to-text (`Listening...` → `Processing...` → `Understood...`) and Text-to-Speech readback.
- **Explicit Verification (No Silent Guessing)**: Displays recognized text with Confirm, Edit, Speak Again, and Cancel options; asks the user when category confidence is low or location is missing.
- **Location Capture**: Speak location, type location, or attach device GPS coordinates (`latitude` / `longitude`), with mandatory user confirmation before submission.
- **Voice Status Tracking**: Speak a complaint ID (`JAN A1B2C3D4`) or ask *"What is the status of my complaint?"* to hear the current status aloud.
- **Status Timeline & History**: Full SQLite-backed `complaint_history` log (`Submitted` → `Assigned` → `In Progress` → `Resolved`).
- **Accessibility Controls**: Large text mode, adjustable voice speed (Slow / Normal), high-contrast civic theme, and full typing fallback when speech recognition is unavailable.
- **Zero Required API Keys**: Runs completely locally with zero paid API keys. Displays `"AI key not configured. Using prototype fallback."` when no optional AI key is set.

---

## Supported Languages

| Language | Script / Native | Speech Code |
| --- | --- | --- |
| English | English | `en-IN` |
| Telugu | తెలుగు | `te-IN` |
| Hindi | हिन्दी | `hi-IN` |
| Kannada | ಕನ್ನಡ | `kn-IN` |
| Tamil | தமிழ் | `ta-IN` |

Additional Indian languages can be added by appending an entry to `SUPPORTED_LANGUAGES` in `frontend/src/context/JanswarContext.jsx` and `ALLOWED_LANGUAGES` in `backend/routes/complaints.js`.

---

## Voice-First Flow

1. **Home** → Tap **Speak Your Complaint**
2. **Speech-to-Text** → Browser captures speech in selected language (`Listening...` → `Processing...` → `Understood...`)
3. **Understand & Categorize** → Detects `Streetlight`, `Garbage`, `Pothole / Road`, `Water Supply`, `Drainage`, or `Other`
4. **Ask Missing Information** → Prompts for location or category confirmation if uncertain
5. **Read Details Back** → Speaks summary aloud and offers **Confirm**, **Edit**, **Speak Again**, or **Cancel**
6. **Persist & Generate ID** → Saves to SQLite (`backend/data/janswar.db`) with `JAN-XXXXXXXX`
7. **Voice Status Tracking** → Track by ID or voice query with full status history

---

## Technology Stack

- **Frontend**: React 19, Vite 6, React Router DOM, Axios, Lucide React, Web Speech API (`SpeechRecognition` & `speechSynthesis`)
- **Backend**: Node.js, Express 5, CORS, UUID
- **Database**: SQLite (`sqlite3` + `sqlite`) persisted at `backend/data/janswar.db`
- **Containerization**: Docker & Docker Compose

---

## Architecture

```
janswarAI/
├── backend/
│   ├── database/db.js          # SQLite schema (complaints + complaint_history)
│   ├── routes/complaints.js    # REST endpoints & input validation
│   ├── data/janswar.db         # Persistent SQLite database file
│   └── server.js               # Express server + static frontend serving
├── frontend/
│   └── src/
│       ├── context/JanswarContext.jsx
│       ├── utils/voiceNlu.js   # Multilingual keyword NLU & voice command parser
│       ├── components/         # Navbar, VoiceButton, ComplaintCard
│       └── pages/              # Home, NewComplaint, TrackComplaint, MyComplaints,
│                               # ComplaintDetails, LanguageSelection, ProfileSettings, Help
├── docker-compose.yml
├── Dockerfile
└── package.json
```

---

## Installation & Running Locally

### 1. Install all dependencies

```bash
npm run install-all
```

### 2. Run in development mode (Backend + Frontend)

```bash
npm run dev
```

- **Frontend URL**: `http://localhost:5173`
- **Backend API URL**: `http://localhost:5000`
- **Health Check**: `http://localhost:5000/api/health`

Individual commands are also available:

```bash
npm run backend
npm run frontend
```

### 3. Production build & single-port serve

```bash
npm run build
npm start
```

---

## Running with Docker

```bash
docker compose up --build
```

The app will be served at `http://localhost:5000` with SQLite data persisted in the `janswar_data` volume.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and SQLite database health check |
| `POST` | `/api/complaints` | Validate and create a new complaint + initial history |
| `GET` | `/api/complaints` | List all complaints (optional `?userId=` and `?status=` filters) |
| `GET` | `/api/complaints/:id` | Get complaint details and full status history |
| `PATCH` | `/api/complaints/:id/status` | Update status (`Submitted`, `Assigned`, `In Progress`, `Resolved`) and append history |

---

## Hackathon Demo Flow

1. Open Janswar at `http://localhost:5173`.
2. Select **English** or **Telugu** (or Hindi/Kannada/Tamil).
3. Tap the microphone and say: *"The streetlight near my house has not been working for three days."*
4. Verify recognized text and detected category (**Streetlight**).
5. When asked for location, speak or enter: *"Near RTC bus stand, Chittoor"* and confirm it.
6. Review/listen to the summary and click **Confirm & Submit**.
7. Note the generated ID (`JAN-XXXXXXXX`) and hear the confirmation spoken aloud.
8. Navigate to **Track Complaint**, speak the ID or say *"What is the status of my complaint?"*, and demonstrate updating statuses (`Submitted` → `Assigned` → `In Progress` → `Resolved`) on the details page.

---

## Limitations

- Browser speech recognition relies on the client browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), so recognition accuracy depends on the browser (Chrome/Edge work best), microphone quality, speaker accent, ambient background noise, and regional OS/browser language support.
- Category detection in the no-key prototype uses deterministic multilingual rule matching rather than a cloud LLM; it is structured behind `analyzeComplaintSpeech` for easy AI upgrade later.

## Future Improvements

- Optional cloud ASR/LLM integration (e.g., Whisper / Indic-ASR + Gemini) when an API key is configured.
- Municipal officer portal with map clustering and automated SLA escalation.
- Offline voice buffering / SMS fallback for low-connectivity rural areas.
