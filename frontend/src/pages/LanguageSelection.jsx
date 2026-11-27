import { useNavigate } from "react-router-dom";
import { CheckCircle, Volume2, Mic, ArrowRight } from "lucide-react";
import { SUPPORTED_LANGUAGES, useJanswar } from "../context/JanswarContext";

function LanguageSelection() {
  const navigate = useNavigate();
  const { language, setLanguage, speak } = useJanswar();

  function selectAndPreview(item) {
    setLanguage(item.name);
    speak(item.greeting, item.name, true);
  }

  return (
    <div className="page-container narrow">
      <div className="page-header">
        <span className="eyebrow">LANGUAGE SELECTION</span>
        <h1>Choose your preferred language.</h1>
        <p>
          Janswar configures speech recognition and voice readback for your chosen Indian language.
          Additional languages can be added easily in the language registry.
        </p>
      </div>

      <div className="language-card-grid">
        {SUPPORTED_LANGUAGES.map((item) => {
          const isSelected = language === item.name;
          return (
            <div
              key={item.name}
              className={`language-choice-card ${isSelected ? "selected" : ""}`}
            >
              <div className="lang-card-top">
                <div>
                  <h3>
                    {item.name} • {item.nativeName}
                  </h3>
                  <span className="lang-code">Speech code: {item.code}</span>
                </div>
                {isSelected && (
                  <span className="confirmed-pill">
                    <CheckCircle size={14} /> Active
                  </span>
                )}
              </div>

              <p className="lang-sample">“{item.sampleComplaint}”</p>

              <div className="button-row">
                <button
                  type="button"
                  className={isSelected ? "primary-button" : "secondary-button"}
                  onClick={() => selectAndPreview(item)}
                >
                  <CheckCircle size={16} />
                  {isSelected ? "Selected" : `Use ${item.name}`}
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => speak(item.greeting, item.name, true)}
                >
                  <Volume2 size={16} />
                  Test Voice
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="button-row" style={{ marginTop: "28px" }}>
        <button
          type="button"
          className="primary-button"
          onClick={() => navigate("/new")}
        >
          <Mic size={18} />
          Speak Your Complaint in {language}
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default LanguageSelection;
