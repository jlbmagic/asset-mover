import React from "react";

function TransferStatus({ transferMutation }) {
  if (transferMutation.isPending) {
    return <p className="status status-working">Transfer in progress...</p>;
  }

  if (transferMutation.isSuccess) {
    return <p className="status status-success">Transfer completed successfully.</p>;
  }

  if (transferMutation.isError) {
    return <p className="status status-error">{transferMutation.error?.message ?? "Transfer failed."}</p>;
  }

  return null;
}

function TransferPanel({ transferMode, selectedCount, canTransfer, transferMutation }) {
  return (
    <article className="panel center-panel">
      <header className="panel-header">
        <h2>Transfer</h2>
        <p>{selectedCount} assets selected</p>
      </header>

      <button
        className="move-button"
        disabled={!canTransfer || transferMutation.isPending}
        onClick={() => transferMutation.mutate()}
        type="button"
      >
        {transferMode === "all" ? "Move Entire Title" : "Move Selected Assets"}
      </button>

      <TransferStatus transferMutation={transferMutation} />
    </article>
  );
}

export default TransferPanel;
