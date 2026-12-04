// FruitSketch header – React + Tailwind CSS
import { useEffect, useRef, useState } from "react";

/* ---------- small icons ---------- */
function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#000" />
      <path d="M12 6.5v11M6.5 12h11" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function FrogIcon() {
  return (
    <svg viewBox="0 0 32 24" className="h-6 w-8 shrink-0" aria-hidden="true">
      <circle cx="9" cy="7" r="5" fill="#000" />
      <circle cx="23" cy="7" r="5" fill="#000" />
      <circle cx="9" cy="7" r="2.2" fill="#fff" />
      <circle cx="23" cy="7" r="2.2" fill="#fff" />
      <ellipse cx="16" cy="15" rx="14" ry="8" fill="#000" />
      <path d="M7 15q9 6 18 0" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[60px] w-[60px]" aria-hidden="true">
      <circle cx="12" cy="8" r="4.6" fill="#000" />
      <path d="M2.5 24c0-6 4.2-9.5 9.5-9.5s9.5 3.5 9.5 9.5z" fill="#000" />
    </svg>
  );
}

function Chevron({ open }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`h-3 w-3 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M2 4l4 4 4-4" stroke="#000" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="#000" />
      {on ? (
        <path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="#000" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M16 9l5 6M21 9l-5 6" stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

/* ---------- helpers ---------- */
// closes a dropdown when you click outside it or press Escape
function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

const MODES = [
  { id: "practice", label: "Practice Mode", emoji: "✏️", hint: "Draw with a guide" },
  { id: "test", label: "Test Mode", emoji: "🎯", hint: "Draw without help" },
  { id: "bonus", label: "Bonus Mode", emoji: "🎁", hint: "Fun challenges" },
];

const NAV_ITEMS = [
  { id: "new-drawing", label: "New Drawing", icon: <PlusIcon /> },
  { id: "fruit-list", label: "Fruit List", icon: <span className="text-2xl">🍎</span> },
  { id: "new-design", label: "New Design", icon: <span className="text-2xl">🎨</span> },
];

/* ---------- main component ---------- */
export default function Header({
  mode = "practice",
  onModeChange = () => {},
  activeNav = "new-drawing",
  onNavigate = () => {},
  stars = 0,
  soundOn = true,
  onToggleSound = () => {},
  childName = "User-00",
  childList = [],
  onSwitchChild = () => {},
  onParentDashboard = () => {},
  onLogout = () => {},
}) {
  const modeMenu = useDropdown();
  const profileMenu = useDropdown();
  const currentMode = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <header className="relative z-10 w-full border border-[#555] bg-panel px-3 py-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* ============ LEFT: mode + quick actions ============ */}
        <div className="flex flex-col gap-3">
          {/* Mode dropdown */}
          <div ref={modeMenu.ref} className="relative w-[205px]">
            <button
              onClick={() => modeMenu.setOpen(!modeMenu.open)}
              aria-haspopup="listbox"
              aria-expanded={modeMenu.open}
              className="flex w-full items-center gap-4 bg-modebox px-3 py-2 text-left transition hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-page"
            >
              <FrogIcon />
              <span className="flex-1 text-[11px] font-bold text-black">{currentMode.label}</span>
              <Chevron open={modeMenu.open} />
            </button>

            {modeMenu.open && (
              <ul role="listbox" className="absolute left-0 top-full z-30 mt-1 w-full border border-[#555] bg-white shadow-lg">
                {MODES.map((m) => (
                  <li key={m.id}>
                    <button
                      role="option"
                      aria-selected={m.id === mode}
                      onClick={() => {
                        onModeChange(m.id);
                        modeMenu.setOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-navbtn ${
                        m.id === mode ? "bg-modebox/40" : ""
                      }`}
                    >
                      <span className="text-lg">{m.emoji}</span>
                      <span className="flex flex-col">
                        <span className="text-[11px] font-bold text-black">{m.label}</span>
                        <span className="text-[10px] text-gray-600">{m.hint}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Quick action buttons */}
          <nav className="flex gap-4">
            {NAV_ITEMS.map((item) => {
              const active = item.id === activeNav;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? "page" : undefined}
                  className="group flex w-[46px] flex-col items-center gap-1 focus:outline-none"
                >
                  <span
                    className={`flex h-[46px] w-[46px] items-center justify-center transition group-hover:bg-white group-focus-visible:ring-2 group-focus-visible:ring-page ${
                      active ? "bg-white ring-2 ring-userbox" : "bg-navbtn"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className={`text-center text-[10px] leading-[1.15] ${active ? "font-bold text-black" : "text-gray-800"}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* ============ CENTER: title ============ */}
        <div className="order-last w-full bg-titlebox px-4 py-3 text-center sm:order-none sm:mx-auto sm:max-w-[535px] sm:flex-1">
          <h1 className="text-[22px] font-bold leading-tight text-black">Fruit Sketch</h1>
          <p className="mt-2 text-[21px] leading-tight text-black">Draw &amp; Learn with us!!</p>
        </div>

        {/* ============ RIGHT: stars, sound, profile ============ */}
        <div className="flex items-start gap-3">
          {/* stars + sound */}
          <div className="flex flex-col items-stretch gap-2 pt-1">
            <div
              className="flex items-center justify-center gap-1.5 bg-titlebox px-3 py-1.5"
              title="Stars earned"
              aria-label={`${stars} stars earned`}
            >
              <span className="text-lg leading-none">⭐</span>
              <span className="text-sm font-bold text-black">{stars}</span>
            </div>
            <button
              onClick={onToggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
              className="flex items-center justify-center bg-titlebox py-1.5 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-page"
            >
              <SoundIcon on={soundOn} />
            </button>
          </div>

          {/* profile */}
          <div ref={profileMenu.ref} className="relative flex flex-col items-center gap-3">
            <button
              onClick={() => profileMenu.setOpen(!profileMenu.open)}
              aria-haspopup="menu"
              aria-expanded={profileMenu.open}
              aria-label="Open profile menu"
              className="flex h-[76px] w-[76px] items-end justify-center overflow-hidden rounded-full bg-avatar transition hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-page"
            >
              <UserIcon />
            </button>
            <span className="bg-userbox px-4 py-2 text-[11px] font-bold text-black">{childName}</span>

            {profileMenu.open && (
              <div role="menu" className="absolute right-0 top-[84px] z-30 w-48 border border-[#555] bg-white shadow-lg">
                {childList.length > 0 && (
                  <div className="border-b border-gray-300 py-1">
                    <p className="px-3 py-1 text-[10px] text-gray-600">Switch child</p>
                    {childList.map((c) => (
                      <button
                        key={c}
                        role="menuitem"
                        onClick={() => {
                          onSwitchChild(c);
                          profileMenu.setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[11px] hover:bg-navbtn ${
                          c === childName ? "font-bold" : ""
                        }`}
                      >
                        {c}
                        {c === childName && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  role="menuitem"
                  onClick={() => {
                    onParentDashboard();
                    profileMenu.setOpen(false);
                  }}
                  className="block w-full px-3 py-2 text-left text-[11px] hover:bg-navbtn"
                >
                  Parent dashboard
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    onLogout();
                    profileMenu.setOpen(false);
                  }}
                  className="block w-full border-t border-gray-300 px-3 py-2 text-left text-[11px] hover:bg-navbtn"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
