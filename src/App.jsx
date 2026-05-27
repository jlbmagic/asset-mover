import React from "react";
import { useAssetMover } from "./context/AssetMoverContext";
import DestinationPanel from "./components/DestinationPanel";
import Hero from "./components/Hero";
import SourcePanel from "./components/SourcePanel";
import TransferPanel from "./components/TransferPanel";

function App() {
  const {
    runtime,
    titles,
    companies,
    sourceTitle,
    sourceTitleId,
    setSourceTitleId,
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
    canTransfer,
    isLoading,
    isError,
    error,
    transferMutation,
  } = useAssetMover();
  console.log(titles);
  const selectedCount = transferMode === "all" ? sourceTitle?.assets.length ?? 0 : selectedAssetIds.length;

  return (
    <main className="shell">
      <Hero isFileMaker={runtime.isFileMaker} />

      {isLoading && <p className="status status-working">Loading titles and companies...</p>}
      {isError && <p className="status status-error">{error?.message ?? "Could not load data."}</p>}

      {!isLoading && !isError && (
        <section className="board">
          <SourcePanel
            clearSelectedAssets={clearSelectedAssets}
            selectAllSourceAssets={selectAllSourceAssets}
            selectedAssetIds={selectedAssetIds}
            setSourceTitleId={setSourceTitleId}
            setTransferMode={setTransferMode}
            sourceTitle={sourceTitle}
            sourceTitleId={sourceTitleId}
            titles={titles}
            toggleAsset={toggleAsset}
            transferMode={transferMode}
          />

          <DestinationPanel
            companies={companies}
            destinationCompanyId={destinationCompanyId}
            destinationTitle={destinationTitle}
            destinationTitleId={destinationTitleId}
            destinationTitles={destinationTitles}
            setDestinationCompanyId={setDestinationCompanyId}
            setDestinationTitleId={setDestinationTitleId}
          />

          <TransferPanel
            canTransfer={canTransfer}
            selectedCount={selectedCount}
            transferMode={transferMode}
            transferMutation={transferMutation}
          />
        </section>
      )}
    </main>
  );
}

export default App;
