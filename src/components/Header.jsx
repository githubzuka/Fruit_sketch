import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PlusIcon, BasketIcon, EaselIcon, PencilIcon, PersonIcon, BrushIcon, InfoIcon, EnvelopeIcon, ChevronDownIcon, HouseIcon } from "./Icons";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: <HouseIcon /> },
  { id: "new-drawing", label: "New Drawing", icon: <PlusIcon /> },
  { id: "fruit-list", label: "Fruit List", icon: <BasketIcon /> },
  { id: "new-design", label: "New Design", icon: <EaselIcon /> },
];

function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

export default function Header({
  activeNav = "new-drawing",
  onNavigate = () => {},
  childName = "Guest",
  userEmail = null,
  onParentDashboard = () => {},
  onAdminDashboard = null,
  onLogout = () => {},
}) {
  const { pathname } = useLocation();
  const profileMenu = useDropdown();

  return (
    <header className="app-header">
      <Link to="/" className="brand-panel" aria-label="FruitSketch home">
        <span className="brand-mark"><PencilIcon /></span>
        <span className="brand-text">
          <h1>Fruit Sketch</h1>
          <p>Draw &amp; Learn 🍎</p>
        </span>
      </Link>

      <nav className="quick-nav" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <button
            type="button"
            key={item.id}
            className={item.id === activeNav ? "nav-tile is-active" : "nav-tile"}
            onClick={() => onNavigate(item.id)}
            aria-current={item.id === activeNav ? "page" : undefined}
          >
            <span className="nav-tile-icon">{item.icon}</span>
            <span className="nav-tile-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="header-right">
        <nav className="header-links" aria-label="About, contact and contribute">
          <Link to="/about" className={`header-link about-link ${pathname === "/about" ? "is-current" : ""}`}><InfoIcon /> About</Link>
          <Link to="/contact" className={`header-link contact-link ${pathname === "/contact" ? "is-current" : ""}`}><EnvelopeIcon /> Contact</Link>
          <Link to="/contribute" className={`header-link contribute-link ${pathname === "/contribute" ? "is-current" : ""}`}><BrushIcon /> Contribute</Link>
        </nav>

        <div ref={profileMenu.ref} className="dropdown-wrap profile-wrap">
          <button
            type="button"
            className="profile-button"
            onClick={() => profileMenu.setOpen(!profileMenu.open)}
            aria-haspopup="menu"
            aria-expanded={profileMenu.open}
            aria-label={`Open profile menu for ${childName}`}
          >
            <span className="avatar"><PersonIcon /></span>
            <span className="profile-name">{childName}</span>
            <span className="chevron-slot"><ChevronDownIcon className={profileMenu.open ? "chevron is-open" : "chevron"} /></span>
          </button>
          {profileMenu.open && (
            <div className="dropdown-menu profile-menu" role="menu">
              {userEmail && <p className="profile-email" title={userEmail}>{userEmail}</p>}
              <button
                type="button"
                role="menuitem"
                className="dropdown-option"
                onClick={() => { onParentDashboard(); profileMenu.setOpen(false); }}
              >
                👨‍👩‍👧 Parent dashboard
              </button>
              {onAdminDashboard && (
                <button
                  type="button"
                  role="menuitem"
                  className="dropdown-option"
                  onClick={() => { onAdminDashboard(); profileMenu.setOpen(false); }}
                >
                  🛠️ Admin dashboard
                </button>
              )}
              {!userEmail && (
                <Link to="/login" role="menuitem" className="dropdown-option" onClick={() => profileMenu.setOpen(false)}>
                  Sign in
                </Link>
              )}
              <button
                type="button"
                role="menuitem"
                className="dropdown-option signout-option"
                onClick={() => { onLogout(); profileMenu.setOpen(false); }}
              >
                🚪 Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
