import FruitIcon from "./FruitIcon";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { PlusIcon, BasketIcon, EaselIcon, PersonIcon, BrushIcon, InfoIcon, EnvelopeIcon, ChevronDownIcon, HouseIcon, MenuIcon, CloseIcon } from "./Icons";
import Logo from "./Logo";
import { DRAWING_MODES } from "../data/fruits";

const NAV_ITEMS = [
  { id: "home", to: "/", label: "Home", icon: <HouseIcon /> },
  { id: "new-drawing", to: "/", label: "New Drawing", icon: <PlusIcon /> },
  { id: "fruit-list", to: "/fruits", label: "Fruit List", icon: <BasketIcon /> },
  { id: "new-design", to: "/design", label: "New Design", icon: <EaselIcon /> },
];

const SECONDARY_LINKS = [
  { to: "/about", label: "About", icon: <InfoIcon />, className: "about-link" },
  { to: "/contact", label: "Contact", icon: <EnvelopeIcon />, className: "contact-link" },
  { to: "/contribute", label: "Contribute", icon: <BrushIcon />, className: "contribute-link" },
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
  mode = null,
  onModeChange = () => { },
  onNavigate = () => { },
  childName = "",
  isSignedIn = false,
  onSignIn = () => { },
  onSignUp = () => { },
  userEmail = null,
  onParentDashboard = () => { },
  onAdminDashboard = null,
  onLogout = () => { },
}) {
  const { pathname } = useLocation();
  const profileMenu = useDropdown();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const handleNavClick = (id) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className={`app-header${mobileOpen ? " is-open" : ""}`}>
      <Link to="/" className="brand-panel" aria-label="FruitSketch home">
        <Logo />
        <span className="brand-text">
          <span className="brand-title">Fruit Sketch</span>
          <span className="brand-tagline">Draw &amp; Learn <span className="tagline-icon"><FruitIcon id="apple" /></span></span>
        </span>
      </Link>

      <button
        type="button"
        className="mobile-menu-button"
        aria-label={mobileOpen ? "Close menu" : "Open menu"}
        aria-expanded={mobileOpen}
        aria-controls="primary-navigation"
        onClick={() => setMobileOpen((open) => !open)}
      >
        {mobileOpen ? <CloseIcon /> : <MenuIcon />}
      </button>

      <div id="primary-navigation" className={`header-nav-wrap${mobileOpen ? " is-open" : ""}`}>
        <nav className="quick-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              to={item.to}
              state={item.id === "new-drawing" ? { startNew: true } : undefined}
              className={item.id === activeNav ? "nav-tile is-active" : "nav-tile"}
              aria-current={item.id === activeNav ? "page" : undefined}
              aria-label={item.label}
              title={item.label}
              onClick={() => handleNavClick(item.id)}
            >
              <span className="nav-tile-icon" aria-hidden="true">{item.icon}</span>
              <span className="nav-tile-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="header-mode-switch" role="group" aria-label="Switch drawing mode">
          <span className="header-mode-label">Mode</span>
          <div className="header-mode-pills">
            {DRAWING_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mode-pill${mode === item.id ? " is-active" : ""}`}
                aria-pressed={mode === item.id}
                aria-label={`${item.label} mode`}
                onClick={() => { closeMenu(); onModeChange(item.id); }}
                title={`${item.label} — ${item.hint}`}
              >
                <span aria-hidden="true">{item.emoji}</span>
                <span className="mode-pill-label">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="header-right">
          <nav className="header-links" aria-label="About, contact and contribute">
            {SECONDARY_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `header-link ${link.className}${isActive ? " is-current" : ""}`
                }
                onClick={closeMenu}
              >
                <span aria-hidden="true">{link.icon}</span> {link.label}
              </NavLink>
            ))}
          </nav>

          {isSignedIn ? (
            <div ref={profileMenu.ref} className="dropdown-wrap profile-wrap">
              <button
                type="button"
                className="profile-button"
                onClick={() => profileMenu.setOpen(!profileMenu.open)}
                aria-haspopup="menu"
                aria-expanded={profileMenu.open}
                aria-label={`Open profile menu for ${childName || "your account"}`}
              >
                <span className="avatar" aria-hidden="true"><PersonIcon /></span>
                <span className="profile-name">{childName || "Account"}</span>
                <span className="chevron-slot" aria-hidden="true"><ChevronDownIcon className={profileMenu.open ? "chevron is-open" : "chevron"} /></span>
              </button>
              {profileMenu.open && (
                <div className="dropdown-menu profile-menu" role="menu">
                  {userEmail && <p className="profile-email" title={userEmail}>{userEmail}</p>}
                  <Link to="/profile" role="menuitem" className="dropdown-option" onClick={() => profileMenu.setOpen(false)}>
                    👤 My profile
                  </Link>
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
          ) : (
            <div className="auth-actions">
              <button type="button" className="button button-ghost auth-action" onClick={() => { closeMenu(); onSignIn(); }}>
                Sign in
              </button>
              <button type="button" className="button button-primary auth-action" onClick={() => { closeMenu(); onSignUp(); }}>
                Sign up
              </button>
            </div>
          )}
        </div>
      </div>

      {mobileOpen && (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={closeMenu}
        />
      )}
    </header>
  );
}
