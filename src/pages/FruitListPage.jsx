import { useState } from "react";

// There is no blackberry emoji, so we draw one as an SVG.
function BlackberryIcon() {
  const berries = [
    [20, 24], [32, 24], [44, 24],
    [14, 36], [26, 36], [38, 36], [50, 36],
    [20, 48], [32, 48], [44, 48],
    [26, 59], [38, 59],
  ];
  return (
    <svg viewBox="0 0 64 72" className="h-[110px] w-[110px]" role="img" aria-label="Blackberry">
      <path d="M32 14c0-6 2-10 6-12" stroke="#4a7c2f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M32 14c-8-6-18-4-22 2 8 4 16 3 22-2z" fill="#5a9a35" />
      <path d="M32 14c8-6 18-4 22 2-8 4-16 3-22-2z" fill="#4a8a2b" />
      {berries.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="7" fill="#2d1b3d" />
          <circle cx={x - 2} cy={y - 2} r="2" fill="#7a5a96" />
        </g>
      ))}
    </svg>
  );
}

const FRUITS = [
  { name: "Apple", icon: "🍎" },
  { name: "Banana", icon: "🍌" },
  { name: "Blackberry", icon: <BlackberryIcon /> },
  { name: "Blueberry", icon: "🫐" },
  { name: "Grapes", icon: "🍇" },
  { name: "Pear", icon: "🍐" },
  { name: "Pineapple", icon: "🍍" },
  { name: "Strawberry", icon: "🍓" },
  { name: "Watermelon", icon: "🍉" },
];

const PER_PAGE = 6;
const TOTAL_PAGES = Math.ceil(FRUITS.length / PER_PAGE);

export default function FruitListPage() {
  const [page, setPage] = useState(0);
  const visible = FRUITS.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);

  return (
    <main className="flex flex-1 flex-col bg-panel p-6">
      <h2 className="mb-4 text-2xl font-bold">Fruit List</h2>

      {/* 6 big cards per page: 3 columns x 2 rows */}
      <div className="grid flex-1 grid-cols-2 gap-5 sm:grid-cols-3">
        {visible.map(({ name, icon }) => (
          <div
            key={name}
            className="flex flex-col items-center justify-center gap-3 bg-navbtn p-6"
          >
            <span className="flex h-[110px] items-center justify-center text-[96px] leading-none">
              {icon}
            </span>
            <span className="text-xl font-bold">{name}</span>
          </div>
        ))}
      </div>

      {/* page controls */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          onClick={() => setPage((p) => p - 1)}
          disabled={page === 0}
          className="bg-userbox px-5 py-2 font-bold transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm font-bold">
          Page {page + 1} of {TOTAL_PAGES}
        </span>
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={page === TOTAL_PAGES - 1}
          className="bg-userbox px-5 py-2 font-bold transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </main>
  );
}
