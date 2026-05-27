import React from "react";

function DestinationPanel({
  companies,
  destinationCompanyId,
  setDestinationCompanyId,
  destinationTitleId,
  setDestinationTitleId,
  destinationTitles,
  destinationTitle,
}) {
  return (
    <article className="panel right-panel">
      <header className="panel-header">
        <h2>Destination</h2>
        <p>Choose where incoming assets should land.</p>
      </header>

      <div className="form-grid">
        <label>
          Customer
          <select onChange={(event) => setDestinationCompanyId(event.target.value)} value={destinationCompanyId}>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Title
          <select onChange={(event) => setDestinationTitleId(event.target.value)} value={destinationTitleId}>
            {destinationTitles.map((title) => (
              <option key={title.id} value={title.id}>
                {title.name} (#{title.titleNumber})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="destination-assets">
        <h3>Existing destination assets</h3>
        {!destinationTitle?.assets.length && <p className="empty-state">No assets in this title.</p>}
        {Boolean(destinationTitle?.assets.length) && (
          <ul>
            {destinationTitle.assets.map((asset) => (
              <li key={asset.id}>{asset.name}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export default DestinationPanel;
