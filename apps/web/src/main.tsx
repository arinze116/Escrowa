import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./index.css";

import { Buffer } from "buffer";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { App } from "@/App";
import { ConfigError } from "@/components/ConfigError";
import { AppProviders } from "@/context/AppProviders";
import { loadConfig } from "@/lib/config";

const globalBuffer = globalThis as { Buffer?: typeof Buffer };
if (!globalBuffer.Buffer) globalBuffer.Buffer = Buffer;

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element not found");

const configResult = loadConfig(import.meta.env);

createRoot(rootElement).render(
  <StrictMode>
    {configResult.ok ? (
      <AppProviders config={configResult.config}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AppProviders>
    ) : (
      <ConfigError missing={configResult.missing} invalid={configResult.invalid} />
    )}
  </StrictMode>,
);
