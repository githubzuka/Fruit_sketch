import { FRUITS } from "../data/fruits";

export default function FruitPicker({ mode, onSelect }) {
  const isTraining = mode === "practice";

  return (
    <section className="setup-section" aria-labelledby="fruit-picker-title">
      <p className="setup-step">STEP 2 · {isTraining ? "TRAINING MODE" : "TEST MODE"}</p>
      <h2 id="fruit-picker-title">{isTraining ? "Pick a fruit to learn" : "Pick your fruit challenge"}</h2>
      <p className="setup-description">
        {isTraining
          ? "Its colorful drawing & step-by-step tips stay right beside your canvas!"
          : "Remember what it looks like, draw it from memory, and submit to see your drawing level!"}
      </p>
      <div className="fruit-picker-grid">
        {FRUITS.map((fruit) => (
          <button
            type="button"
            className={`fruit-choice tone-${fruit.tone}`}
            key={fruit.id}
            onClick={() => onSelect(fruit)}
          >
            <span className="fruit-choice-image"><fruit.Art /></span>
            <span className="fruit-choice-name">{fruit.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
