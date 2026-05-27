import React from "react";

function Hero({ isFileMaker }) {
  return (
    <section className="hero">
      <div>
        <p>
          Transfer full titles or hand-picked assets between customers and destination titles.
          {isFileMaker ? " Live FileMaker mode." : " Preview mode with local seed data."}
        </p>
      </div>
    </section>
  );
}

export default Hero;
