import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FRUITS } from "../data/fruits";
import { ArrowIcon } from "../components/Icons";
import BackHomeLink from "../components/BackHomeLink";

export default function FruitListPage() {
  const [query, setQuery] = useState("");
  const fruits = useMemo(
    () => FRUITS.filter((fruit) => fruit.name.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  );

  return (
    <main className="page-content inner-page">
      <BackHomeLink />
      <section className="page-intro">
        <p className="eyebrow">PICK YOUR INSPIRATION</p>
        <div className="page-intro-row">
          <div>
            <h1>Fruit library</h1>
            <p>Every great sketch starts with something you love. Pick any fruit below and start drawing.</p>
          </div>
          <label className="search-field">
            <span aria-hidden="true">⌕</span>
            <span className="visually-hidden">Search fruits</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a fruit" />
          </label>
        </div>
      </section>

      <section className="fruit-grid" aria-label="Available fruits">
        {fruits.map((fruit) => (
          <article className={`fruit-card tone-${fruit.tone}`} key={fruit.id}>
            <span className="fruit-illustration" aria-hidden="true">
              <fruit.Art />
            </span>
            <div className="fruit-card-copy">
              <h2>{fruit.name}</h2>
              <p>{fruit.note}</p>
              <Link to="/" state={{ fruit: fruit.name }} className="text-link">Draw this <ArrowIcon /></Link>
            </div>
          </article>
        ))}
        {fruits.length === 0 && (
          <div className="empty-state">
            <span aria-hidden="true">🍐</span>
            <h2>No fruit found</h2>
            <p>Try searching for apple, pear, or another favorite.</p>
          </div>
        )}
      </section>
    </main>
  );
}
