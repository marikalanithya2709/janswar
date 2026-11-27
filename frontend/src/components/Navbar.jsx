import { Link, NavLink } from "react-router-dom";
import {
  Mic,
  Home,
  Search,
  ClipboardList,
  HelpCircle,
  Languages,
  Settings
} from "lucide-react";
import { useJanswar } from "../context/JanswarContext";

function Navbar() {
  const { selectedLanguage } = useJanswar();

  return (
    <nav className="navbar" aria-label="Main navigation">
      <Link to="/" className="brand">
        <div className="brand-icon">
          <Mic size={20} />
        </div>

        <div>
          <div className="brand-name">Janswar</div>
          <div className="brand-subtitle">Speak. Report. Track.</div>
        </div>
      </Link>

      <div className="nav-links">
        <NavLink to="/" end>
          <Home size={17} />
          <span>Home</span>
        </NavLink>

        <NavLink to="/new">
          <Mic size={17} />
          <span>Speak</span>
        </NavLink>

        <NavLink to="/track">
          <Search size={17} />
          <span>Track</span>
        </NavLink>

        <NavLink to="/complaints">
          <ClipboardList size={17} />
          <span>My Complaints</span>
        </NavLink>

        <NavLink to="/languages">
          <Languages size={17} />
          <span>{selectedLanguage.nativeName}</span>
        </NavLink>

        <NavLink to="/settings">
          <Settings size={17} />
          <span>Settings</span>
        </NavLink>

        <NavLink to="/help">
          <HelpCircle size={17} />
          <span>Help</span>
        </NavLink>
      </div>
    </nav>
  );
}

export default Navbar;
