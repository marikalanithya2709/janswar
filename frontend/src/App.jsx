import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import { JanswarProvider, useJanswar } from "./context/JanswarContext";

import Home from "./pages/Home";
import NewComplaint from "./pages/NewComplaint";
import TrackComplaint from "./pages/TrackComplaint";
import MyComplaints from "./pages/MyComplaints";
import ComplaintDetails from "./pages/ComplaintDetails";
import LanguageSelection from "./pages/LanguageSelection";
import ProfileSettings from "./pages/ProfileSettings";
import Help from "./pages/Help";

function AppShell() {
  const { aiConfigured, backendStatus } = useJanswar();

  return (
    <div className="app">
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/new" element={<NewComplaint />} />
          <Route path="/track" element={<TrackComplaint />} />
          <Route path="/complaints" element={<MyComplaints />} />
          <Route path="/complaint/:id" element={<ComplaintDetails />} />
          <Route path="/languages" element={<LanguageSelection />} />
          <Route path="/settings" element={<ProfileSettings />} />
          <Route path="/help" element={<Help />} />
        </Routes>
      </main>

      <footer className="footer">
        <div>
          <strong>Janswar — Speak. Report. Track.</strong>
          <span>Voice-first civic services for India</span>
        </div>

        <p>
          {aiConfigured
            ? "AI understanding active"
            : "AI key not configured. Using prototype fallback."}{" "}
          • Backend: {backendStatus === "connected" ? "Connected" : backendStatus}
        </p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <JanswarProvider>
      <AppShell />
    </JanswarProvider>
  );
}

export default App;
