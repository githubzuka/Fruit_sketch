import { FRUITS } from "../data/fruits";

export default function FruitPicker({ mode, onSelect }) {
  const isTraining = mode === "practice";

  return (
    <section className="setup-section" aria-labelledby="fruit-picker-title">
      <p className="setup-step">STEP 2 · {isTraining ? "TRAINING MODE" : "TEST MODE"}</p>
      <h2 id="fruit-picker-title">{isTraining ? "Pick a fruit" : "Pick an image"}</h2>
      <p className="setup-description">
        {isTraining ? "Its picture will stay beside your canvas." : "Then draw it from memory. No picture while drawing!"}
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
