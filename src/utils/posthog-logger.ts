import { SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import type { Logger } from "@opentelemetry/api-logs";

/**
 * Dedicated PostHog log exporter. Only lines emitted through `getPostHogLogger()` /
 * the helpers below are sent to PostHog Logs; the app's existing console output is untouched.
 *
 * To also route other loggers into PostHog, emit through `getPostHogLogger()` from them.
 */

const SHUTDOWN_TIMEOUT_MS = 3000;

let provider: LoggerProvider | null = null;
let logger: Logger | null = null;
let initialized = false;
let startupLogged = false;
let hasWarnedMissingConfig = false;

function warnMissing(name: string) {
  if (hasWarnedMissingConfig || process.env.NODE_ENV === "production") return;
  hasWarnedMissingConfig = true;
  console.warn(
    `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
  );
}

function readEnv(name: string): string | undefined {
  const raw =
    process.env[name] ??
    (import.meta.env as Record<string, string | undefined>)[name];
  return typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
}

function registerShutdownFlush() {
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => {
      // Flush only at shutdown, bounded so a slow PostHog host cannot hold the process open.
      emit(SeverityNumber.INFO, "INFO", "server_shutting_down", {
        signal,
      });
      void Promise.race([
        provider?.shutdown().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, SHUTDOWN_TIMEOUT_MS)),
      ]).finally(() => {
        // The default handler was removed by `once`; re-raise so the process still exits.
        process.kill(process.pid, signal);
      });
    });
  }
}

/** Returns the dedicated PostHog logger, or null when PostHog is not configured. */
export function getPostHogLogger(): Logger | null {
  if (initialized) return logger;
  initialized = true;

  const token = readEnv("VITE_PUBLIC_POSTHOG_PROJECT_TOKEN");
  if (!token) {
    warnMissing("VITE_PUBLIC_POSTHOG_PROJECT_TOKEN");
    return null;
  }
  const host = readEnv("VITE_PUBLIC_POSTHOG_HOST");
  if (!host) {
    warnMissing("VITE_PUBLIC_POSTHOG_HOST");
    return null;
  }

  try {
    provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "skild" }),
      processors: [
        new BatchLogRecordProcessor(
          new OTLPLogExporter({
            url: `${host.replace(/\/+$/, "")}/i/v1/logs`,
            headers: { Authorization: `Bearer ${token}` },
          }),
        ),
      ],
    });
    // Take the logger from our own provider, not the global `logs` API.
    logger = provider.getLogger("skild-server");
    registerShutdownFlush();
  } catch {
    logger = null;
  }
  return logger;
}

function emit(
  severityNumber: SeverityNumber,
  severityText: string,
  body: string,
  attributes: Record<string, string | number | boolean> = {},
) {
  try {
    getPostHogLogger()?.emit({ severityNumber, severityText, body, attributes });
  } catch {
    // Logging must never affect the app's own work.
  }
}

/** Emits a single line the first time the server handles a request. Non-blocking. */
export function logServerStarted() {
  if (startupLogged) return;
  startupLogged = true;
  emit(SeverityNumber.INFO, "INFO", "server_started", {
    node_env: process.env.NODE_ENV ?? "development",
  });
}
