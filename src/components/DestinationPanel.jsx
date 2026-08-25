import React, { useEffect, useMemo, useState } from "react";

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
        <p className="title-row-meta">
          {[
            company.accountNumber && `Account: ${company.accountNumber}`,
            company.storageAcctName && `Storage: ${company.storageAcctName}`,
          ]
            .filter(Boolean)
            .join(" | ") || "No account details"}
        </p>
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
      {Boolean(title.filmNumber) && (
        <span className="pill">{`Film #: ${title.filmNumber}`}</span>
      )}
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
  sourceTitle,
  transferMode,
  transferMutation,
}) {
  const [newTitle, setNewTitle] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  // Auto-fill the new-title box with the source title until an existing destination title is chosen.
  useEffect(() => {
    setNewTitle(destinationTitleId ? "" : sourceTitle?.name ?? "");
  }, [destinationTitleId, sourceTitle?.name]);

  const handleDestinationTitleChange = (value) => {
    setNewTitle(value);

    if (value.trim()) {
      setDestinationTitleId("");
    }
  };

  const handleDestinationCompanySelect = (companyId) => {
    setDestinationTitleId("");
    setDestinationCompanyId(companyId);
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

  const runCancelTransfer = () => {
    FileMaker.PerformScript(
      "Cancel Transfer Assets",
      JSON.stringify({ action: "Cancel" })
    );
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
  const filteredCompanies = useMemo(() => {
    const term = customerSearchTerm.trim().toLowerCase();
    if (!term) {
      return sortedCompanies;
    }

    return sortedCompanies.filter((company) =>
      [company.name, company.accountNumber, company.storageAcctName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [customerSearchTerm, sortedCompanies]);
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
    <>
      <article className="panel customer-panel">
        <header className="panel-header">
          <h2>Customer</h2>
          <p>Choose where incoming assets should land.</p>
        </header>

        {Boolean(sortedCompanies.length) && (
          <label
            className="asset-search-field"
            htmlFor="destination-customer-search"
          >
            <span>Search customers</span>
            <input
              id="destination-customer-search"
              onChange={(event) => setCustomerSearchTerm(event.target.value)}
              placeholder="Search by name, account, or storage account"
              type="search"
              value={customerSearchTerm}
            />
          </label>
        )}

        {!sortedCompanies.length && (
          <p className="empty-state">No customers available.</p>
        )}

        {Boolean(sortedCompanies.length) && !filteredCompanies.length && (
          <p className="empty-state">
            No customers match "{customerSearchTerm.trim()}".
          </p>
        )}

        {Boolean(filteredCompanies.length) && (
          <div className="title-list customer-list">
            {filteredCompanies.map((company) => (
              <DestinationCompanyRow
                key={company.id}
                company={company}
                isActive={company.id === destinationCompanyId}
                onClick={() => handleDestinationCompanySelect(company.id)}
              />
            ))}
          </div>
        )}
      </article>

      <article className="panel destination-panel">
        <header className="panel-header">
          <h2>Destination Titles</h2>
          <p>We'll check for a matching title, or you can enter a new one.</p>
        </header>

        {transferMode !== "all" && !destinationCompanyId && (
          <p className="empty-state">Select a customer to view its titles.</p>
        )}

        {transferMode !== "all" && Boolean(destinationCompanyId) && (
          <p className="destination-selection-status">Customer selected.</p>
        )}

        {Boolean(destinationCompanyId) && isDestinationTitlesLoading && (
          <p className="status status-working">
            Checking for a matching title...
          </p>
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
            <p className="empty-state">
              No matching title found for this customer.
            </p>
          )}

        {transferMode !== "all" &&
          Boolean(sortedDestinationTitles.length) &&
          !isDestinationTitlesLoading && (
            <div className="title-list destination-title-list">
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

          {showTransferButton && (
            <button
              className="cancel-button"
              disabled={transferMutation.isPending}
              onClick={runCancelTransfer}
              type="button"
            >
              Cancel
            </button>
          )}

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
    </>
  );
}

export default DestinationPanel;
