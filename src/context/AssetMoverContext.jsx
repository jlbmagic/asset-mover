import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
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

function normalizeTitle(rawTitle) {
  const titleFieldData = rawTitle?.fieldData ?? rawTitle ?? {};
  const assets = extractAssetsFromTitle(rawTitle);

  return {
    id: String(titleFieldData.__kp_TitleID ?? titleFieldData._kp_TitleID ?? rawTitle?.recordId ?? ""),
    titleId: titleFieldData.__kp_TitleID ?? titleFieldData._kp_TitleID ?? null,
    recordId: rawTitle?.recordId,
    modId: rawTitle?.modId,
    name: titleFieldData.Title ?? titleFieldData.title ?? "Untitled",
    titleNumber: titleFieldData.TitleNumber ?? titleFieldData.titleNumber ?? "--",
    date: titleFieldData.Date ?? "",
    companyId: titleFieldData._kf_CompanyID ?? titleFieldData.companyId ?? "",
    assets: assets.map((asset) => ({
      id: String(asset["ttl_ASSET::__kp_Asset_ID"] ?? asset.__kp_Asset_ID ?? asset.assetId ?? asset.recordId ?? ""),
      assetId: asset["ttl_ASSET::__kp_Asset_ID"] ?? asset.__kp_Asset_ID ?? asset.assetId ?? null,
      recordId: asset.recordId,
      modId: asset.modId,
      name: asset["ttl_ASSET::AssetName"] ?? asset.AssetName ?? asset.assetName ?? "Unnamed Asset",
      creationDate: asset["ttl_ASSET::CreationDate"] ?? asset.CreationDate ?? "",
      currentLocation: asset["ttl_ASSET::CurrentLocation"] ?? asset.CurrentLocation ?? "",
      companyId: asset["ttl_ASSET::_kf_CompanyID"] ?? asset._kf_CompanyID ?? "",
      titleId: String(asset["ttl_ASSET::_kf_TitleID"] ?? asset._kf_TitleID ?? ""),
    })),
  };
}

function normalizeCompany(rawCompany) {
  const companyFieldData = rawCompany?.fieldData ?? rawCompany ?? {};

  return {
    id: companyFieldData.__kp_CompanyID ?? "",
    recordId: rawCompany?.recordId,
    modId: rawCompany?.modId,
    name: companyFieldData.CompanyName ?? companyFieldData.companyName ?? "Unnamed Company",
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

export function AssetMoverProvider({ children, initialCompanyId }) {
  const [bootstrapData, setBootstrapData] = useState(() => {
    if (typeof window === "undefined") {
      return null;
    }

    return parseBootstrapPayload(window.__ASSET_MOVER_BOOTSTRAP__);
  });
  const [bootstrapVersion, setBootstrapVersion] = useState(() => (bootstrapData ? 1 : 0));

  const [sourceTitleId, setSourceTitleId] = useState("");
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
      window.removeEventListener("asset-mover:bootstrap", handleBootstrapUpdate);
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
    queryKey: ["asset-mover", "titles", initialCompanyId, bootstrapVersion],
    queryFn: async () => {
      if (bootstrapData?.titles) {
        return bootstrapData.titles.map(normalizeTitle);
      }

      if (!isFileMakerRuntime()) {
        return mockTitlesResponse.map(normalizeTitle);
      }

      const result = await runFileMakerScript(SCRIPT_NAMES.fetchData, { type: "assets", companyId: initialCompanyId });
      const payload = unwrapCollection(result, ["assets", "titles"]);
console.log("Raw titles payload:", result, "Unwrapped:", payload);
      return payload.map(normalizeTitle);
    },
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
console.log(titlesQuery.data)
  const companiesQuery = useQuery({
    queryKey: ["asset-mover", "companies", bootstrapVersion],
    queryFn: async () => {
      if (bootstrapData?.companies) {
        return bootstrapData.companies.map(normalizeCompany);
      }

      if (!isFileMakerRuntime()) {
        return mockCompaniesResponse.map(normalizeCompany);
      }

      const result = await runFileMakerScript(SCRIPT_NAMES.fetchData, { type: "companies" });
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

  useEffect(() => {
    if (!titles.length || sourceTitleId) {
      return;
    }

    setSourceTitleId(titles[0].id);
  }, [sourceTitleId, titles]);

  useEffect(() => {
    if (!companies.length || destinationCompanyId) {
      return;
    }

    setDestinationCompanyId(companies[0].id);
  }, [companies, destinationCompanyId]);

  const sourceTitle = useMemo(
    () => titles.find((title) => title.id === sourceTitleId) ?? null,
    [sourceTitleId, titles]
  );

  const destinationTitles = useMemo(
    () => titles.filter((title) => title.companyId === destinationCompanyId),
    [destinationCompanyId, titles]
  );

  useEffect(() => {
    if (!destinationTitles.length) {
      setDestinationTitleId("");
      return;
    }

    const hasValidSelection = destinationTitles.some((title) => title.id === destinationTitleId);
    if (!hasValidSelection) {
      setDestinationTitleId(destinationTitles[0].id);
    }
  }, [destinationTitleId, destinationTitles]);

  const destinationTitle = useMemo(
    () => titles.find((title) => title.id === destinationTitleId) ?? null,
    [destinationTitleId, titles]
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
    mutationFn: async () => {
      if (!sourceTitle) {
        throw new Error("Choose a source title first.");
      }

      if (!destinationCompanyId) {
        throw new Error("Choose a destination company.");
      }

      if (!destinationTitleId) {
        throw new Error("Choose a destination title.");
      }

      const assetIds =
        transferMode === "all"
          ? sourceTitle.assets.map((asset) => asset.assetId)
          : sourceTitle.assets
              .filter((asset) => selectedAssetIds.includes(asset.id))
              .map((asset) => asset.assetId);

      if (!assetIds.length) {
        throw new Error("Select one or more assets to transfer.");
      }

      const payload = {
        source: {
          titleId: sourceTitle.titleId,
          titleRecordId: sourceTitle.recordId,
          companyId: sourceTitle.companyId,
        },
        destination: {
          companyId: destinationCompanyId,
          titleId: destinationTitle?.titleId,
          titleRecordId: destinationTitle?.recordId,
        },
        transferMode,
        assetIds,
        requestedAt: new Date().toISOString(),
      };

      if (!isFileMakerRuntime()) {
        return runLocalTransfer(transferMode, payload);
      }

      return runFileMakerScript(SCRIPT_NAMES.transfer, payload);
    },
  });

  const canTransfer = useMemo(() => {
    if (!sourceTitle || !destinationCompanyId || !destinationTitleId) {
      return false;
    }

    if (transferMode === "all") {
      return sourceTitle.assets.length > 0;
    }

    return selectedAssetIds.length > 0;
  }, [destinationCompanyId, destinationTitleId, selectedAssetIds.length, sourceTitle, transferMode]);
console.log(titles)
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
    canTransfer,
    isLoading: titlesQuery.isLoading || companiesQuery.isLoading,
    isError: titlesQuery.isError || companiesQuery.isError,
    error: titlesQuery.error || companiesQuery.error || transferMutation.error,
    transferMutation,
  };

  return <AssetMoverContext.Provider value={value}>{children}</AssetMoverContext.Provider>;
}

export function useAssetMover() {
  const context = useContext(AssetMoverContext);

  if (!context) {
    throw new Error("useAssetMover must be used inside AssetMoverProvider");
  }

  return context;
}
