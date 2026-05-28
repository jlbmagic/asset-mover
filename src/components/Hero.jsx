import React from "react";

function Hero({ isFileMaker }) {
  return (
    <section className="hero hero-card" aria-label="Asset mover overview">
      <div className="hero-copy">
        <p className="eyebrow hero-eyebrow">Asset Mover</p>
        <h1>Move Titles With Confidence</h1>
        <p>
          Transfer full titles or hand-picked assets between customers and
          destination titles.
          {isFileMaker
            ? " Connected to live FileMaker data."
            : " Running in preview mode with local seed data."}
        </p>
      </div>

      <div className="hero-meta" aria-live="polite">
        <p className="hero-meta-label">Mode</p>
        <p
          className={`hero-meta-value ${
            isFileMaker ? "is-live" : "is-preview"
          }`}
        >
          {isFileMaker ? "Live FileMaker" : "Preview"}
        </p>
      </div>
    </section>
  );
}

export default Hero;
