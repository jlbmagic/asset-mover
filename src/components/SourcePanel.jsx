import React from "react";

function TitleRow({ title, isActive, onClick }) {
  return (
    <button className={`title-row ${isActive ? "is-active" : ""}`} onClick={onClick} type="button">
      <div className="title-row-main">
        <p className="title-row-name">{title.name}</p>
        <p className="title-row-meta">#{title.titleNumber}</p>
      </div>
      <span className="pill">{title.assets.length} assets</span>
    </button>
  );
}

function AssetSelectorList({ sourceTitle, selectedAssetIds, transferMode, toggleAsset }) {
  if (!sourceTitle) {
    return <p className="empty-state">Pick a title to inspect assets.</p>;
  }

  if (!sourceTitle.assets.length) {
    return <p className="empty-state">No assets found in this title.</p>;
  }

  if (transferMode === "all") {
    return (
      <div className="all-assets-preview">
        <p>All {sourceTitle.assets.length} assets in this title will move together.</p>
      </div>
    );
  }

  return (
    <div className="asset-list">
      {sourceTitle.assets.map((asset) => (
        <label key={asset.id} className="asset-item">
          <input
            checked={selectedAssetIds.includes(asset.id)}
            onChange={() => toggleAsset(asset.id)}
            type="checkbox"
          />
          <span className="asset-item-name">{asset.name}</span>
          <span className="asset-item-date">{asset.creationDate || "No date"}</span>
        </label>
      ))}
    </div>
  );
}

function SourcePanel({
  titles,
  sourceTitle,
  sourceTitleId,
  setSourceTitleId,
  transferMode,
  setTransferMode,
  selectedAssetIds,
  toggleAsset,
  selectAllSourceAssets,
  clearSelectedAssets,
}) {
  return (
    <article className="panel left-panel">
      <header className="panel-header">
        <h2>Source</h2>
        <p>Select a title and choose what to move.</p>
      </header>

      <div className="title-list">
        {titles.map((title) => (
          <TitleRow
            key={title.id}
            isActive={title.id === sourceTitleId}
            onClick={() => setSourceTitleId(title.id)}
            title={title}
          />
        ))}
      </div>

      <div className="mode-toggle" role="radiogroup" aria-label="Transfer mode">
        <label>
          <input
            checked={transferMode === "all"}
            name="transfer-mode"
            onChange={() => setTransferMode("all")}
            type="radio"
            value="all"
          />
          Move whole title
        </label>
        <label>
          <input
            checked={transferMode === "some"}
            name="transfer-mode"
            onChange={() => setTransferMode("some")}
            type="radio"
            value="some"
          />
          Move selected assets
        </label>
      </div>

      {transferMode === "some" && (
        <div className="asset-actions">
          <button onClick={selectAllSourceAssets} type="button">
            Select all
          </button>
          <button onClick={clearSelectedAssets} type="button">
            Clear
          </button>
        </div>
      )}

      <AssetSelectorList
        selectedAssetIds={selectedAssetIds}
        sourceTitle={sourceTitle}
        toggleAsset={toggleAsset}
        transferMode={transferMode}
      />
    </article>
  );
}

export default SourcePanel;
