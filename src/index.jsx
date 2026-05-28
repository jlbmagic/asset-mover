import React from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { AssetMoverProvider } from "./context/AssetMoverContext";

const queryClient = new QueryClient();
const container = document.getElementById("root");
const root = createRoot(container);

function render(companyId, titleId) {
  root.render(
    <QueryClientProvider client={queryClient}>
      <AssetMoverProvider initialCompanyId={companyId} initialTitleId={titleId}>
        <App />
      </AssetMoverProvider>
    </QueryClientProvider>
  );
}

window.loadApp = (json) => {
  const object = JSON.parse(json);
  const { companyId, titleId } = object;
  render(companyId, titleId);
};
