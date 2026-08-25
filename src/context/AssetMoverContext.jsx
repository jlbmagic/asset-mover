import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mockCompaniesResponse, mockTitlesResponse } from "../data/mockData";
import { SCRIPT_NAMES, isFileMakerRuntime, runFileMakerScript } from "../lib/fmClient";

const AssetMoverContext = createContext(null);

function firstArrayValue(record) {
  if (!record || typeof record !== "object") {
    return [];
  }

  for (const value of Object.values(record)) {
    if (Array.isArray(value)) {
      return value;
    }
  }

  return [];
}

function extractAssetsFromTitle(rawTitle) {
  const portalData = rawTitle?.portalData ?? rawTitle?.PortalData ?? {};

  return (
    portalData.Assets ??
    portalData.assets ??
    rawTitle?.Assets ??
    rawTitle?.assets ??
    firstArrayValue(portalData) ??
    []
  );
}

function firstNonEmptyString(...values) {
  for (const value of values) {
    if (typeof value !== "string") {
      continue;
    }

    const trimmed = value.trim();
    if (trimmed) {
      return trimmed;
    }
  }

  return null;
}

function normalizeTitle(rawTitle) {
  const titleFieldData = rawTitle?.fieldData ?? rawTitle ?? {};
  const assets = extractAssetsFromTitle(rawTitle);

  return {
    id: String(
      titleFieldData.__kp_TitleID ??
        titleFieldData._kp_TitleID ??
        rawTitle?.recordId ??
        ""
    ),
    titleId: titleFieldData.__kp_TitleID ?? titleFieldData._kp_TitleID ?? null,
    recordId: rawTitle?.recordId,
    modId: rawTitle?.modId,
    name: titleFieldData.Title ?? titleFieldData.title ?? "Untitled",
    titleNumber:
      titleFieldData.TitleNumber ?? titleFieldData.titleNumber ?? "--",
    filmNumber: titleFieldData.FilmNumber ?? titleFieldData.filmNumber ?? "",
    date: titleFieldData.Date ?? "",
    companyId: titleFieldData._kf_CompanyID ?? titleFieldData.companyId ?? "",
    assets: assets.map((asset) => ({
      id: String(
        asset["ttl_ASSET__active::__kp_Asset_ID"] ??
          asset.__kp_Asset_ID ??
          asset.assetId ??
          asset.recordId ??
          ""
      ),
      assetId:
        asset["ttl_ASSET__active::__kp_Asset_ID"] ??
        asset.__kp_Asset_ID ??
        asset.assetId ??
        null,
      recordId: asset.recordId,
      modId: asset.modId,
      name:
        firstNonEmptyString(
          asset["ttl_ASSET__active::Description"],
          asset["ttl_ASSET::Description"],
          asset.Description,
          asset.description,
          asset["ttl_ASSET__active::AssetName__aer"],
          asset.AssetName__aer,
          asset["ttl_ASSET::AssetName"],
          asset.AssetName,
          asset.assetName
        ) ?? "Unnamed Asset",
      barcode:
        asset["ttl_ASSET__active::PTABarcode"] ??
        asset.PTABarcode ??
        asset.ptaBarcode ??
        "",
      creationDate:
        asset["ttl_ASSET__active::CreationDate"] ?? asset.CreationDate ?? "",
      currentLocation:
        asset["ttl_ASSET__active::CurrentLocation"] ??
        asset.CurrentLocation ??
        "",
      companyId:
        asset["ttl_ASSET__active::_kf_CompanyID"] ?? asset._kf_CompanyID ?? "",
      titleId: String(
        asset["ttl_ASSET__active::_kf_TitleID"] ?? asset._kf_TitleID ?? ""
      ),
    })),
  };
}

// Lightweight match used by the destination title-name search (no asset portal data).
function normalizeTitleMatch(rawTitle) {
  const titleFieldData = rawTitle?.fieldData ?? rawTitle ?? {};

  return {
    id: String(
      titleFieldData.__kp_TitleID ??
        titleFieldData._kp_TitleID ??
        rawTitle?.recordId ??
        ""
    ),
    titleId: titleFieldData.__kp_TitleID ?? titleFieldData._kp_TitleID ?? null,
    recordId: rawTitle?.recordId,
    modId: rawTitle?.modId,
    name: titleFieldData.Title ?? titleFieldData.title ?? "Untitled",
    filmNumber:
      titleFieldData.FilmNumber ?? titleFieldData.filmNumber ?? "",
    companyId: titleFieldData._kf_CompanyID ?? titleFieldData.companyId ?? "",
    assets: [],
  };
}

function normalizeCompany(rawCompany) {
  const companyFieldData = rawCompany?.fieldData ?? rawCompany ?? {};

  return {
    id: companyFieldData.__kp_CompanyID ?? "",
    recordId: rawCompany?.recordId,
    modId: rawCompany?.modId,
    name:
      companyFieldData.CompanyName ??
      companyFieldData.companyName ??
      "Unnamed Company",
    accountNumber:
      companyFieldData.AccountNumber ?? companyFieldData.accountNumber ?? "",
    storageAcctName:
      companyFieldData.StorageAcctName ??
      companyFieldData.storageAcctName ??
      "",
  };
}

function parseBootstrapPayload(payload) {
  if (!payload) {
    return null;
  }

  if (Array.isArray(payload)) {
    return { titles: payload };
  }

  if (payload.data && Array.isArray(payload.data)) {
    return { titles: payload.data, companies: payload.companies ?? null };
  }

  if (payload.titles || payload.companies) {
    return {
      titles: payload.titles ?? null,
      companies: payload.companies ?? null,
    };
  }

  return null;
}

function toArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === "object") {
    return [value];
  }

  return [];
}

function tryParseJson(value) {
  if (typeof value !== "string") {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function unwrapCollection(result, preferredKeys = []) {
  if (Array.isArray(result)) {
    return result;
  }

  const parsedRoot = tryParseJson(result);
  if (Array.isArray(parsedRoot)) {
    return parsedRoot;
  }

  if (parsedRoot && typeof parsedRoot === "object") {
    const nested = unwrapCollection(parsedRoot, preferredKeys);
    if (nested.length) {
      return nested;
    }
  }

  if (!result || typeof result !== "object") {
    return [];
  }

  const searchOrder = [
    ...preferredKeys,
    ...preferredKeys.map((key) => key.charAt(0).toUpperCase() + key.slice(1)),
    "data",
    "Data",
    "records",
    "Records",
    "foundSet",
    "foundset",
    "FoundSet",
    "Foundset",
    "result",
    "Result",
    "results",
    "Results",
    "response",
    "Response",
    "payload",
    "Payload",
  ];

  for (const key of searchOrder) {
    const value = result[key];

    if (Array.isArray(value)) {
      return value;
    }

    if (value && typeof value === "object") {
      const nested = unwrapCollection(value, preferredKeys);
      if (nested.length) {
        return nested;
      }
    }

    const parsed = tryParseJson(value);
    if (Array.isArray(parsed)) {
      return parsed;
    }

    if (parsed && typeof parsed === "object") {
      const nested = unwrapCollection(parsed, preferredKeys);
      if (nested.length) {
        return nested;
      }
    }
  }

  const parsedRaw = tryParseJson(result.raw);
  if (Array.isArray(parsedRaw)) {
    return parsedRaw;
  }

  if (parsedRaw && typeof parsedRaw === "object") {
    return unwrapCollection(parsedRaw, preferredKeys);
  }

  for (const [key, value] of Object.entries(result)) {
    if (!preferredKeys.some((candidate) => candidate.toLowerCase() === key.toLowerCase())) {
      continue;
    }

    if (Array.isArray(value)) {
      return value;
    }

    const parsed = tryParseJson(value);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  }

  return [];
}

function runLocalTransfer(mode, payload) {
  return {
    ok: true,
    mode,
    message: "Local preview mode: no FileMaker script executed.",
    transferPayload: payload,
    transferredAt: new Date().toISOString(),
  };
}

export function AssetMoverProvider({
  children,
  initialCompanyId,
  initialTitleId,
}) {
  const queryClient = useQueryClient();
  const [bootstrapData, setBootstrapData] = useState(() => {
    if (typeof window === "undefined") {
      return null;
    }

    return parseBootstrapPayload(window.__ASSET_MOVER_BOOTSTRAP__);
  });
  const [bootstrapVersion, setBootstrapVersion] = useState(() =>
    bootstrapData ? 1 : 0
  );

  const [sourceTitleId, setSourceTitleId] = useState(() =>
    initialTitleId ? String(initialTitleId) : ""
  );
  const [transferMode, setTransferMode] = useState("all");
  const [selectedAssetIds, setSelectedAssetIds] = useState([]);
  const [destinationCompanyId, setDestinationCompanyId] = useState("");
  const [destinationTitleId, setDestinationTitleId] = useState("");
  const [lastScriptCall, setLastScriptCall] = useState(null);

  useEffect(() => {
    function handleBootstrapUpdate(event) {
      const parsedPayload = parseBootstrapPayload(event.detail);
      if (parsedPayload) {
        setBootstrapData(parsedPayload);
        setBootstrapVersion((version) => version + 1);
      }
    }

    window.addEventListener("asset-mover:bootstrap", handleBootstrapUpdate);

    return () => {
      window.removeEventListener(
        "asset-mover:bootstrap",
        handleBootstrapUpdate
      );
    };
  }, []);

  useEffect(() => {
    function handleScriptCall(event) {
      setLastScriptCall(event.detail ?? null);
    }

    window.addEventListener("asset-mover:script-call", handleScriptCall);

    return () => {
      window.removeEventListener("asset-mover:script-call", handleScriptCall);
    };
  }, []);

  const titlesQuery = useQuery({
    queryKey: [
      "asset-mover",
      "titles",
      initialCompanyId,
      initialTitleId,
      bootstrapVersion,
    ],
    queryFn: async () => {
      if (bootstrapData?.titles) {
        return toArray(bootstrapData.titles).map(normalizeTitle);
      }

      if (!isFileMakerRuntime()) {
        return mockTitlesResponse.map(normalizeTitle);
      }

      const result = await runFileMakerScript(SCRIPT_NAMES.fetchData, {
        type: "assets",
        companyId: initialCompanyId,
        titleId: initialTitleId,
      });
      const payload = unwrapCollection(result, ["assets", "titles"]);

      return payload.map(normalizeTitle);
    },
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const companiesQuery = useQuery({
    queryKey: ["asset-mover", "companies", bootstrapVersion],
    queryFn: async () => {
      if (bootstrapData?.companies) {
        return toArray(bootstrapData.companies).map(normalizeCompany);
      }

      if (!isFileMakerRuntime()) {
        return mockCompaniesResponse.map(normalizeCompany);
      }

      const result = await runFileMakerScript(SCRIPT_NAMES.fetchData, {
        type: "companies",
      });
      const payload = unwrapCollection(result, ["companies", "customers"]);

      return payload.map(normalizeCompany);
    },
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const titles = titlesQuery.data ?? [];
  const companies = companiesQuery.data ?? [];
  const sourceTitleName =
    titles.find((title) => title.id === sourceTitleId)?.name ?? "";

  const destinationTitlesQuery = useQuery({
    queryKey: [
      "asset-mover",
      "destination-titles",
      destinationCompanyId,
      sourceTitleName,
    ],
    queryFn: async () => {
      if (!destinationCompanyId || !sourceTitleName) {
        return [];
      }

      if (!isFileMakerRuntime()) {
        const term = sourceTitleName.trim().toLowerCase();
        return mockTitlesResponse
          .map(normalizeTitle)
          .filter(
            (title) =>
              title.companyId === destinationCompanyId &&
              title.name?.trim().toLowerCase() === term
          );
      }

      // Search the destination company's titles for an existing match by name.
      const result = await runFileMakerScript(SCRIPT_NAMES.fetchData, {
        type: "titleSearch",
        companyId: destinationCompanyId,
        name: sourceTitleName,
      });
      const payload = unwrapCollection(result, ["titles"]);

      return payload.map(normalizeTitleMatch);
    },
    enabled:
      Boolean(destinationCompanyId) &&
      Boolean(sourceTitleName) &&
      transferMode !== "all",
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const destinationTitles = destinationTitlesQuery.data ?? [];

  useEffect(() => {
    if (!titles.length || sourceTitleId) {
      return;
    }

    setSourceTitleId(titles[0].id);
  }, [sourceTitleId, titles]);

  const sourceTitle = useMemo(
    () => titles.find((title) => title.id === sourceTitleId) ?? null,
    [sourceTitleId, titles]
  );

  useEffect(() => {
    if (!destinationTitles.length) {
      setDestinationTitleId("");
      return;
    }

    if (transferMode === "all") {
      setDestinationTitleId("");
      return;
    }

    const hasValidSelection = destinationTitles.some(
      (title) => title.id === destinationTitleId
    );
    if (hasValidSelection) {
      return;
    }

    const sourceTitleName = sourceTitle?.name?.trim().toLowerCase();
    const matchingTitle = sourceTitleName
      ? destinationTitles.find(
          (title) => title.name?.trim().toLowerCase() === sourceTitleName
        )
      : null;

    setDestinationTitleId(matchingTitle ? matchingTitle.id : "");
  }, [destinationTitleId, destinationTitles, sourceTitle, transferMode]);

  const destinationTitle = useMemo(
    () =>
      destinationTitles.find((title) => title.id === destinationTitleId) ??
      null,
    [destinationTitleId, destinationTitles]
  );

  useEffect(() => {
    setSelectedAssetIds([]);
  }, [sourceTitleId]);

  const toggleAsset = useCallback((assetId) => {
    setSelectedAssetIds((current) => {
      if (current.includes(assetId)) {
        return current.filter((id) => id !== assetId);
      }

      return [...current, assetId];
    });
  }, []);

  const selectAllSourceAssets = useCallback(() => {
    setSelectedAssetIds(sourceTitle?.assets.map((asset) => asset.id) ?? []);
  }, [sourceTitle]);

  const clearSelectedAssets = useCallback(() => {
    setSelectedAssetIds([]);
  }, []);

  const transferMutation = useMutation({
    mutationFn: async (variables = {}) => {
      const trimmedNewTitle = String(variables?.newTitle ?? "").trim();
      const usesNewDestinationTitle = Boolean(trimmedNewTitle);

      if (!sourceTitle) {
        throw new Error("Choose a source title first.");
      }

      if (!destinationCompanyId) {
        throw new Error("Choose a destination company.");
      }

      if (transferMode !== "all" && !destinationTitleId && !trimmedNewTitle) {
        throw new Error("Choose a destination title or enter a new title.");
      }

      const assetIds =
        transferMode === "all"
          ? sourceTitle.assets.map((asset) => asset.assetId)
          : sourceTitle.assets
              .filter((asset) => selectedAssetIds.includes(asset.id))
              .map((asset) => asset.assetId);

      if (transferMode !== "all" && !assetIds.length) {
        throw new Error("Select one or more assets to transfer.");
      }

      const destinationPayload = {
        companyId: destinationCompanyId,
      };

      const destinationTitleIdentifier =
        destinationTitle?.titleId ?? destinationTitleId ?? null;
      const destinationTitleRecordIdentifier =
        destinationTitle?.recordId ?? null;

      if (transferMode !== "all") {
        if (usesNewDestinationTitle) {
          destinationPayload.newTitle = trimmedNewTitle;
          destinationPayload.title = trimmedNewTitle;
          destinationPayload.titleName = trimmedNewTitle;
        } else {
          destinationPayload.titleId = destinationTitleIdentifier;
          destinationPayload.titleRecordId = destinationTitleRecordIdentifier;
        }
      }

      const payload = {
        source: {
          titleId: sourceTitle.titleId,
          titleRecordId: sourceTitle.recordId,
          companyId: sourceTitle.companyId,
        },
        destination: destinationPayload,
        transferMode,
        assetIds,
        newTitle: trimmedNewTitle,
        destinationCompanyId,
        destinationTitleId: usesNewDestinationTitle
          ? null
          : destinationTitleIdentifier,
        destinationTitleRecordId: usesNewDestinationTitle
          ? null
          : destinationTitleRecordIdentifier,
        destinationNewTitle: usesNewDestinationTitle ? trimmedNewTitle : null,
        requestedAt: new Date().toISOString(),
      };

      if (!isFileMakerRuntime()) {
        return runLocalTransfer(transferMode, payload);
      }

      return runFileMakerScript(SCRIPT_NAMES.transfer, payload);
    },
    onSuccess: async (result) => {
      if (String(result?.result ?? "").toLowerCase() !== "success") {
        return;
      }

      setSelectedAssetIds([]);

      await queryClient.invalidateQueries({
        queryKey: ["asset-mover", "titles"],
      });

      if (destinationCompanyId) {
        await queryClient.invalidateQueries({
          queryKey: ["asset-mover", "destination-titles", destinationCompanyId],
        });
      }
    },
  });

  const canTransfer = useMemo(() => {
    if (!sourceTitle || !destinationCompanyId) {
      return false;
    }

    if (transferMode === "all") {
      return true;
    }

    return selectedAssetIds.length > 0;
  }, [
    destinationCompanyId,
    selectedAssetIds.length,
    sourceTitle,
    transferMode,
  ]);

  const value = {
    runtime: {
      isFileMaker: isFileMakerRuntime(),
      isDev: import.meta.env.DEV,
      scriptNames: SCRIPT_NAMES,
    },
    debug: {
      lastScriptCall,
    },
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
    isDestinationTitlesLoading:
      transferMode !== "all" &&
      (destinationTitlesQuery.isLoading || destinationTitlesQuery.isFetching),
    destinationTitlesError:
      transferMode !== "all" ? destinationTitlesQuery.error : null,
    canTransfer,
    isLoading: titlesQuery.isLoading || companiesQuery.isLoading,
    isError: titlesQuery.isError || companiesQuery.isError,
    error: titlesQuery.error || companiesQuery.error || transferMutation.error,
    transferMutation,
  };

  return (
    <AssetMoverContext.Provider value={value}>
      {children}
    </AssetMoverContext.Provider>
  );
}

export function useAssetMover() {
  const context = useContext(AssetMoverContext);

  if (!context) {
    throw new Error("useAssetMover must be used inside AssetMoverProvider");
  }

  return context;
}
