import React from "react";

function DebugBanner({ runtime, debug }) {
  if (!runtime?.isDev) {
    return null;
  }

  const lastScriptCall = debug?.lastScriptCall;

  return (
    <section className="debug-banner" aria-live="polite">
      <p className="debug-title">Dev Script Trace</p>
      {!lastScriptCall && <p className="debug-empty">No FileMaker script call yet.</p>}
      {lastScriptCall && (
        <>
          <p>
            <strong>Script:</strong> {lastScriptCall.scriptName}
          </p>
          <p>
            <strong>Called:</strong> {new Date(lastScriptCall.calledAt).toLocaleTimeString()}
          </p>
          <p>
            <strong>Timeout:</strong> {lastScriptCall.timeout}ms
          </p>
          <pre>{JSON.stringify(lastScriptCall.parameter, null, 2)}</pre>
        </>
      )}
    </section>
  );
}

export default DebugBanner;
