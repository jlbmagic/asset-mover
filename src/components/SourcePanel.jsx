import React from "react";
import { Box, MoveHorizontal } from "lucide-react";

const alphabeticalCollator = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

function AssetSelectorList({
  sourceTitle,
  selectedAssetIds,
  transferMode,
  toggleAsset,
  searchTerm,
}) {
  if (!sourceTitle) {
    return <p className="empty-state">No source title loaded.</p>;
  }

  if (!sourceTitle.assets.length) {
    return null;
  }

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredAssets =
    normalizedSearch.length === 0
      ? sourceTitle.assets
      : sourceTitle.assets.filter((asset) =>
          asset.name.toLowerCase().includes(normalizedSearch)
        );
  const sortedAssets = [...filteredAssets].sort((left, right) =>
    alphabeticalCollator.compare(left.name ?? "", right.name ?? "")
  );

  if (!sortedAssets.length) {
    return (
      <p className="empty-state source-empty-state">
        No assets match "{searchTerm.trim()}".
      </p>
    );
  }

  if (transferMode === "all") {
    return (
      <div className="all-assets-preview">
        <p>
          All {sortedAssets.length} matching assets in this title will move
          together.
        </p>
      </div>
    );
  }

  return (
    <div className="asset-list">
      {sortedAssets.map((asset) => (
        <label key={asset.id} className="asset-item">
          <input
            checked={selectedAssetIds.includes(asset.id)}
            onChange={() => toggleAsset(asset.id)}
            type="checkbox"
          />
          <span className="asset-item-name">
            {asset.barcode && (
              <span className="asset-item-barcode">{asset.barcode}</span>
            )}
            {asset.name}
          </span>
          <span className="asset-item-date">
            {asset.creationDate || "No date"}
          </span>
        </label>
      ))}
    </div>
  );
}

function SourcePanel({
  sourceTitle,
  transferMode,
  setTransferMode,
  selectedAssetIds,
  toggleAsset,
  selectAllSourceAssets,
  clearSelectedAssets,
}) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const hasChildAssets = Boolean(sourceTitle?.assets?.length);

  React.useEffect(() => {
    if (transferMode === "all") {
      setSearchTerm("");
    }
  }, [transferMode]);

  React.useEffect(() => {
    if (!hasChildAssets && transferMode !== "all") {
      setTransferMode("all");
    }
  }, [hasChildAssets, setTransferMode, transferMode]);

  return (
    <article className="panel left-panel">
      <header className="panel-header">
        <h2>Source</h2>
        <p>Review the selected title and choose what to move.</p>
      </header>

      <div className="source-title-card" role="status" aria-live="polite">
        <p className="source-title-label">Source title</p>
        <p className="source-title-name">
          {sourceTitle?.name ?? "Untitled"}
          {Boolean(sourceTitle?.filmNumber) && (
            <span className="source-title-film-number">{` (Film #: ${sourceTitle.filmNumber})`}</span>
          )}
        </p>
        <p className="source-title-meta">
          {`${sourceTitle?.assets.length ?? 0} asset${
            (sourceTitle?.assets.length ?? 0) !== 1 ? "s" : ""
          } available`}
        </p>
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
          <Box className="mode-option-icon" aria-hidden="true" />
          Move whole title
        </label>
        {hasChildAssets && (
          <label>
            <input
              checked={transferMode === "some"}
              name="transfer-mode"
              onChange={() => setTransferMode("some")}
              type="radio"
              value="some"
            />
            <MoveHorizontal className="mode-option-icon" aria-hidden="true" />
            Move selected assets
          </label>
        )}
      </div>

      {transferMode === "some" && hasChildAssets && (
        <div className="asset-toolbar">
          <label className="asset-search-field" htmlFor="source-asset-search">
            <span>Search assets</span>
            <input
              id="source-asset-search"
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Filter by asset name"
            />
          </label>

          <div className="asset-actions">
            <button onClick={selectAllSourceAssets} type="button">
              Select all
            </button>
            <button onClick={clearSelectedAssets} type="button">
              Clear
            </button>
          </div>
        </div>
      )}

      <AssetSelectorList
        selectedAssetIds={selectedAssetIds}
        searchTerm={searchTerm}
        sourceTitle={sourceTitle}
        toggleAsset={toggleAsset}
        transferMode={transferMode}
      />
    </article>
  );
}

export default SourcePanel;
