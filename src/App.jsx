import React from "react";
import { useAssetMover } from "./context/AssetMoverContext";
import DestinationPanel from "./components/DestinationPanel";
import Hero from "./components/Hero";
import SourcePanel from "./components/SourcePanel";

function App() {
  const {
    runtime,
    companies,
    sourceTitle,
    transferMode,
    setTransferMode,
    selectedAssetIds,
    toggleAsset,
    selectAllSourceAssets,
    clearSelectedAssets,
    destinationCompanyId,
    setDestinationCompanyId,
    destinationTitleId,
    setDestinationTitleId,
    destinationTitle,
    destinationTitles,
    isDestinationTitlesLoading,
    destinationTitlesError,
    canTransfer,
    isLoading,
    isError,
    error,
    transferMutation,
  } = useAssetMover();

  const selectedCount = transferMode === "all" ? sourceTitle?.assets.length ?? 0 : selectedAssetIds.length;

  return (
    <main className="shell">
      {/* <Hero isFileMaker={runtime.isFileMaker} /> */}

      {isLoading && (
        <p className="status status-working">Loading titles and companies...</p>
      )}
      {isError && (
        <p className="status status-error">
          {error?.message ?? "Could not load data."}
        </p>
      )}

      {!isLoading && !isError && (
        <section className="board">
          <SourcePanel
            clearSelectedAssets={clearSelectedAssets}
            selectAllSourceAssets={selectAllSourceAssets}
            selectedAssetIds={selectedAssetIds}
            setTransferMode={setTransferMode}
            sourceTitle={sourceTitle}
            toggleAsset={toggleAsset}
            transferMode={transferMode}
          />

          <DestinationPanel
            canTransfer={canTransfer}
            companies={companies}
            destinationCompanyId={destinationCompanyId}
            destinationTitle={destinationTitle}
            destinationTitleId={destinationTitleId}
            destinationTitles={destinationTitles}
            destinationTitlesError={destinationTitlesError}
            isDestinationTitlesLoading={isDestinationTitlesLoading}
            selectedCount={selectedCount}
            setDestinationCompanyId={setDestinationCompanyId}
            setDestinationTitleId={setDestinationTitleId}
            sourceCompanyId={sourceTitle?.companyId ?? ""}
            sourceTitle={sourceTitle}
            transferMode={transferMode}
            transferMutation={transferMutation}
          />
        </section>
      )}
    </main>
  );
}

export default App;
