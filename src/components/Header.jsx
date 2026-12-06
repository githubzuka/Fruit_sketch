import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DRAWING_MODES } from "../data/fruits";
import { PlusIcon, BasketIcon, EaselIcon, PencilIcon, ImageIcon, LightbulbIcon, GiftIcon, ChevronDownIcon, PersonIcon, InfoIcon, EnvelopeIcon } from "./Icons";

const MODE_ICONS = {
  practice: ImageIcon,
  test: LightbulbIcon,
  bonus: GiftIcon,
};

function Chevron({ open }) {
  return <ChevronDownIcon className={open ? "chevron is-open" : "chevron"} />;
}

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

const NAV_ITEMS = [
  {
    id: "new-drawing",
    label: <>New<br /> Drawing</>,
    icon: <PlusIcon />,
  },
  { id: "fruit-list", label: <>Fruit<br /> List</>, icon: <BasketIcon /> },
  { id: "new-design", label: <>New<br /> Design</>, icon: <EaselIcon /> },
];

export default function Header({
  mode = null,
  onModeChange = () => {},
  activeNav = "new-drawing",
  onNavigate = () => {},
  childName = "User-00",
  childList = [],
  onSwitchChild = () => {},
  onParentDashboard = () => {},
  onLogout = () => {},
}) {
  const modeMenu = useDropdown();
  const profileMenu = useDropdown();
  const currentMode = DRAWING_MODES.find((item) => item.id === mode);

  return (
    <header className="app-header">
      <div className="header-left">
        <div ref={modeMenu.ref} className="dropdown-wrap mode-wrap">
          <button
            type="button"
            className="mode-trigger"
            onClick={() => modeMenu.setOpen(!modeMenu.open)}
            aria-haspopup="listbox"
            aria-expanded={modeMenu.open}
          >
            {currentMode ? (currentMode.id === "practice" ? <ImageIcon /> : currentMode.id === "test" ? <LightbulbIcon /> : <GiftIcon />) : <PencilIcon />}
            <span>{currentMode ? `${currentMode.label} Mode` : "Selected Mode"}</span>
            <Chevron open={modeMenu.open} />
          </button>
          {modeMenu.open && (
            <ul className="dropdown-menu mode-menu" role="listbox" aria-label="Select drawing mode">
              {DRAWING_MODES.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={item.id === mode}
                    className="dropdown-option"
                    onClick={() => {
                      onModeChange(item.id);
                      modeMenu.setOpen(false);
                    }}
                  >
                    <span className="mode-option-icon" aria-hidden="true">{(() => {
                      const ModeIcon = MODE_ICONS[item.id];
                      return <ModeIcon />;
                    })()}</span>
                    <span><strong>{item.label} Mode</strong><small>{item.hint}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav className="quick-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              type="button"
              key={item.id}
              className={item.id === activeNav ? "nav-tile is-active" : "nav-tile"}
              onClick={() => {
                onNavigate(item.id);
              }}
              aria-current={item.id === activeNav ? "page" : undefined}
            >
              <span className="nav-tile-icon">{item.icon}</span>
              <span className="nav-tile-label">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="brand-panel">
        <div className="brand-row">
          <PencilIcon className="brand-mark" />
          <h1>Fruit Sketch</h1>
        </div>
        <p>Draw &amp; Learn with us!!</p>
      </div>

      <div className="header-right">
        <nav className="header-links" aria-label="About and contact">
          <Link to="/about" className="header-link about-link"><InfoIcon /> <span className="link-text">About Us</span></Link>
          <Link to="/contact" className="header-link contact-link"><EnvelopeIcon /> <span className="link-text">Contact Us</span></Link>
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
          </button>
          {profileMenu.open && (
            <div className="dropdown-menu profile-menu" role="menu">
              {childList.length > 0 && (
                <div className="child-switcher">
                  <p className="dropdown-label">Switch profile</p>
                  {childList.map((name) => (
                    <button
                      type="button"
                      key={name}
                      role="menuitem"
                      className="dropdown-option"
                      onClick={() => {
                        onSwitchChild(name);
                        profileMenu.setOpen(false);
                      }}
                    >
                      <span className="avatar avatar-small">{name.slice(0, 1)}</span>
                      <span>{name}</span>
                      {name === childName && <span className="checkmark">✓</span>}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                role="menuitem"
                className="dropdown-option"
                onClick={() => {
                  onParentDashboard();
                  profileMenu.setOpen(false);
                }}
              >
                Parent dashboard
              </button>
              <Link to="/login" role="menuitem" className="dropdown-option" onClick={() => profileMenu.setOpen(false)}>
                Sign in
              </Link>
              <Link to="/signup" role="menuitem" className="dropdown-option" onClick={() => profileMenu.setOpen(false)}>
                Create account
              </Link>
              <button
                type="button"
                role="menuitem"
                className="dropdown-option signout-option"
                onClick={() => {
                  onLogout();
                  profileMenu.setOpen(false);
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
