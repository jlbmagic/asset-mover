import FMGofer from "fm-gofer";

const DEFAULT_TIMEOUT_MS = Number(import.meta.env.VITE_FM_TIMEOUT_MS ?? 15000);

export const SCRIPT_NAMES = {
  fetchData: import.meta.env.VITE_FM_FETCH_DATA_SCRIPT ?? "Fetch Data",
  transfer: import.meta.env.VITE_FM_TRANSFER_SCRIPT ?? "Transfer Assets",
};

export function isFileMakerRuntime() {
  return typeof window !== "undefined" && Boolean(window.FileMaker);
}

function emitScriptCall(scriptName, parameter, timeout) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("asset-mover:script-call", {
      detail: {
        scriptName,
        parameter,
        timeout,
        calledAt: new Date().toISOString(),
      },
    })
  );
}

function parseResult(result) {
  if (typeof result !== "string") {
    return result;
  }

  try {
    return JSON.parse(result);
  } catch {
    return { raw: result };
  }
}

export async function runFileMakerScript(scriptName, parameter = {}, timeout = DEFAULT_TIMEOUT_MS) {
  if (!isFileMakerRuntime()) {
    throw new Error("FileMaker runtime is not available.");
  }

  emitScriptCall(scriptName, parameter, timeout);
  const response = await FMGofer.PerformScript(scriptName, parameter, timeout);
  return parseResult(response);
}
