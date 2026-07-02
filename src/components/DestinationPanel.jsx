import React, { useMemo, useState } from "react";

const alphabeticalCollator = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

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
  const [newTitle, setNewTitle] = useState("");

  const handleDestinationTitleChange = (value) => {
    setNewTitle(value);

    if (value.trim()) {
      setDestinationTitleId("");
    }
  };

  const handleDestinationTitleSelect = (titleId) => {
    setNewTitle("");
    setDestinationTitleId(titleId);
  };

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
    FileMaker.PerformScript("End Transfer", JSON.stringify(parameter));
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
  const sortedCompanies = useMemo(
    () =>
      [...companies].sort((left, right) =>
        alphabeticalCollator.compare(left.name ?? "", right.name ?? "")
      ),
    [companies]
  );
  const sortedDestinationTitles = useMemo(
    () =>
      [...destinationTitles].sort((left, right) =>
        alphabeticalCollator.compare(left.name ?? "", right.name ?? "")
      ),
    [destinationTitles]
  );
  const sortedDestinationAssets = useMemo(
    () =>
      [...(destinationTitle?.assets ?? [])].sort((left, right) =>
        alphabeticalCollator.compare(left.name ?? "", right.name ?? "")
      ),
    [destinationTitle?.assets]
  );

  return (
    <article className="panel right-panel">
      <header className="panel-header">
        <h2>Destination</h2>
        <p>Choose where incoming assets should land and run the move.</p>
      </header>

      {!sortedCompanies.length && (
        <p className="empty-state">No customers available.</p>
      )}

      {Boolean(sortedCompanies.length) && (
        <div className="title-list">
          {sortedCompanies.map((company) => (
            <DestinationCompanyRow
              key={company.id}
              company={company}
              isActive={company.id === destinationCompanyId}
              onClick={() => setDestinationCompanyId(company.id)}
            />
          ))}
        </div>
      )}

      {transferMode !== "all" && !destinationCompanyId && (
        <p className="empty-state">Select a customer to view its titles.</p>
      )}

      {Boolean(destinationCompanyId) && isDestinationTitlesLoading && (
        <p className="status status-working">Loading destination titles...</p>
      )}

      {!isDestinationTitlesLoading &&
        Boolean(destinationCompanyId) &&
        transferMode !== "all" &&
        destinationTitlesError && (
          <p className="status status-error">
            {destinationTitlesError.message ??
              "Could not load destination titles."}
          </p>
        )}

      {transferMode !== "all" &&
        Boolean(destinationCompanyId) &&
        !isDestinationTitlesLoading &&
        !destinationTitlesError &&
        !sortedDestinationTitles.length && (
          <p className="empty-state">No titles found for this customer.</p>
        )}

      {transferMode !== "all" &&
        Boolean(sortedDestinationTitles.length) &&
        !isDestinationTitlesLoading && (
          <div className="title-list">
            {sortedDestinationTitles.map((title) => (
              <DestinationTitleRow
                key={title.id}
                isActive={title.id === destinationTitleId}
                onClick={() => handleDestinationTitleSelect(title.id)}
                title={title}
              />
            ))}
          </div>
        )}

      {transferMode !== "all" && (
        <label className="destination-title-field">
          <span>Enter new title</span>
          <input
            onChange={(event) =>
              handleDestinationTitleChange(event.target.value)
            }
            placeholder="Enter new title"
            type="text"
            value={newTitle}
          />
        </label>
      )}

      {transferMode !== "all" && Boolean(sortedDestinationAssets.length) && (
        <div className="destination-assets">
          <h3>Existing destination assets</h3>

          <ul>
            {sortedDestinationAssets.map((asset) => (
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
            onClick={() =>
              transferMutation.mutate({ newTitle: newTitle.trim() })
            }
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
