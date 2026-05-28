import React, { useMemo } from "react";

function TransferStatus({ transferMutation }) {
  if (transferMutation.isPending) {
    return <p className="status status-working">Transfer in progress...</p>;
  }

  if (transferMutation.isSuccess) {
    return (
      <p className="status status-success">Transfer completed successfully.</p>
    );
  }

  if (transferMutation.isError) {
    return (
      <p className="status status-error">
        {transferMutation.error?.message ?? "Transfer failed."}
      </p>
    );
  }

  return null;
}

function DestinationCompanyRow({ company, isActive, onClick }) {
  return (
    <button
      className={`title-row ${isActive ? "is-active" : ""}`}
      onClick={onClick}
      type="button"
    >
      <div className="title-row-main">
        <p className="title-row-name">{company.name}</p>
      </div>
    </button>
  );
}

function DestinationTitleRow({ title, isActive, onClick }) {
  return (
    <button
      className={`title-row ${isActive ? "is-active" : ""}`}
      onClick={onClick}
      type="button"
    >
      <div className="title-row-main">
        <p className="title-row-name">{title.name}</p>
      </div>
      <span className="pill">{`${title.assets.length} asset${
        title.assets.length !== 1 ? "s" : ""
      }`}</span>
    </button>
  );
}

function DestinationPanel({
  canTransfer,
  companies,
  destinationCompanyId,
  setDestinationCompanyId,
  destinationTitleId,
  setDestinationTitleId,
  destinationTitles,
  destinationTitlesError,
  destinationTitle,
  isDestinationTitlesLoading,
  selectedCount,
  sourceCompanyId,
  transferMode,
  transferMutation,
}) {
  const successfulTransfer = useMemo(() => {
    if (!transferMutation.isSuccess) {
      return null;
    }

    const result = transferMutation.data;
    if (!result || typeof result !== "object") {
      return null;
    }

    if (String(result.result ?? "").toLowerCase() !== "success") {
      return null;
    }

    return {
      sourceCompany: String(result.sourceCompany ?? sourceCompanyId ?? ""),
      destinationCompany: String(
        result.destinationCompany ?? destinationCompanyId ?? ""
      ),
      raw: result,
    };
  }, [
    destinationCompanyId,
    sourceCompanyId,
    transferMutation.data,
    transferMutation.isSuccess,
  ]);

  const runEndTransfer = (parameter) => {
    FileMaker.PerformScript("End Transfer", parameter);
  };

  const hasSuccessfulTransfer = Boolean(successfulTransfer);
  const isSameCompanyTransfer =
    hasSuccessfulTransfer &&
    successfulTransfer.destinationCompany === successfulTransfer.sourceCompany;

  const showCloseButton = hasSuccessfulTransfer;
  const showGoToDestinationButton =
    hasSuccessfulTransfer &&
    !isSameCompanyTransfer &&
    Boolean(successfulTransfer.destinationCompany);

  const showTransferButton = !hasSuccessfulTransfer;

  return (
    <article className="panel right-panel">
      <header className="panel-header">
        <h2>Destination</h2>
        <p>Choose where incoming assets should land and run the move.</p>
      </header>

      {!companies.length && (
        <p className="empty-state">No customers available.</p>
      )}

      {Boolean(companies.length) && (
        <div className="title-list">
          {companies.map((company) => (
            <DestinationCompanyRow
              key={company.id}
              company={company}
              isActive={company.id === destinationCompanyId}
              onClick={() => setDestinationCompanyId(company.id)}
            />
          ))}
        </div>
      )}

      {isDestinationTitlesLoading && (
        <p className="status status-working">Loading destination titles...</p>
      )}

      {!isDestinationTitlesLoading &&
        transferMode !== "all" &&
        destinationTitlesError && (
          <p className="status status-error">
            {destinationTitlesError.message ??
              "Could not load destination titles."}
          </p>
        )}

      {transferMode !== "all" &&
        !isDestinationTitlesLoading &&
        !destinationTitlesError &&
        !destinationTitles.length && (
          <p className="empty-state">No titles found for this customer.</p>
        )}

      {transferMode !== "all" &&
        Boolean(destinationTitles.length) &&
        !isDestinationTitlesLoading && (
          <div className="title-list">
            {destinationTitles.map((title) => (
              <DestinationTitleRow
                key={title.id}
                isActive={title.id === destinationTitleId}
                onClick={() => setDestinationTitleId(title.id)}
                title={title}
              />
            ))}
          </div>
        )}

      {transferMode !== "all" && Boolean(destinationTitle?.assets.length) && (
        <div className="destination-assets">
          <h3>Existing destination assets</h3>

          <ul>
            {destinationTitle.assets.map((asset) => (
              <li key={asset.id}>{asset.name}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="destination-transfer">
        <div className="panel-header">
          <h3>Transfer</h3>
          <p>{selectedCount} assets selected</p>
        </div>

        {showTransferButton && (
          <button
            className="move-button"
            disabled={!canTransfer || transferMutation.isPending}
            onClick={() => transferMutation.mutate()}
            type="button"
          >
            {transferMode === "all"
              ? "Move Entire Title"
              : "Move Selected Assets"}
          </button>
        )}

        <TransferStatus transferMutation={transferMutation} />

        {showCloseButton && (
          <button
            className="move-button"
            onClick={() => runEndTransfer({ action: "Close" })}
            type="button"
          >
            Close
          </button>
        )}

        {showGoToDestinationButton && (
          <button
            className="move-button"
            onClick={() =>
              runEndTransfer({
                action: "GoTo",
                destination: successfulTransfer.destinationCompany,
              })
            }
            type="button"
          >
            Go to Destination Company
          </button>
        )}
      </div>
    </article>
  );
}

export default DestinationPanel;
