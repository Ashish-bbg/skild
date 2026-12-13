import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { useEffect, useRef } from "react";
import { useUser } from "@clerk/tanstack-react-start";
import { PostHogProvider, usePostHog } from "@posthog/react";

import ClerkProvider from "../integrations/clerk/provider";

import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";

import appCss from "../styles.css?url";

import type { QueryClient } from "@tanstack/react-query";
import Navbar from "#/components/Navbar";
import Crosshair from "#/components/Crosshair";

interface MyRouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Skild - The Registry for Agentic Intelligence",
      },
      {
        name: "description",
        content:
          "Discover, public and operate reusable agent capabilities from a route-driven workspace.",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
});

const rawPosthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const posthogToken =
  typeof rawPosthogToken === "string" && rawPosthogToken.trim()
    ? rawPosthogToken.trim()
    : undefined;

// Only emit the browser console error on the client in development when the token is unconfigured.
if (typeof window !== "undefined" && !posthogToken && import.meta.env.DEV) {
  console.error(
    "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

/**
 * Keeps PostHog identity in sync with the Clerk session. Renders nothing.
 * Must be rendered inside both PostHogProvider and ClerkProvider.
 *
 * - Signed in: identify with the stable Clerk user id (PII goes on the person, not on events).
 * - Signed out after having been identified: reset so the next visitor starts clean.
 */
function PostHogIdentify() {
  const posthog = usePostHog();
  const { isLoaded, isSignedIn, user } = useUser();
  const identifiedId = useRef<string | null>(null);

  const userId = isSignedIn ? user.id : null;
  const email = isSignedIn ? user.primaryEmailAddress?.emailAddress : undefined;
  const name = isSignedIn ? user.fullName : null;

  // Synchronizes an external system (the PostHog SDK) with Clerk's auth state.
  useEffect(() => {
    if (!isLoaded) return;

    if (userId) {
      if (identifiedId.current === userId) return;
      // Switching directly between accounts: drop the previous identity first.
      if (identifiedId.current) posthog.reset();
      posthog.identify(userId, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
      });
      identifiedId.current = userId;
    } else if (identifiedId.current) {
      // Logout: only reset the transition out of an identified session.
      posthog.reset();
      identifiedId.current = null;
    }
  }, [isLoaded, userId, email, name, posthog]);

  return null;
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const app = (
    <ClerkProvider>
      {posthogToken ? <PostHogIdentify /> : null}
      <div id="root-layout">
        <header>
          <div className="frame">
            <Navbar />
            <Crosshair />
            <Crosshair />
          </div>
        </header>
        <main>
          <div className="frame">{children}</div>
        </main>
      </div>
      <TanStackDevtools
        config={{
          position: "bottom-right",
        }}
        plugins={[
          {
            name: "Tanstack Router",
            render: <TanStackRouterDevtoolsPanel />,
          },
          TanStackQueryDevtools,
        ]}
      />
    </ClerkProvider>
  );

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Skip PostHogProvider when the project token is missing instead of passing an empty apiKey. */}
        {posthogToken ? (
          <PostHogProvider
            apiKey={posthogToken}
            options={{
              api_host:
                import.meta.env.VITE_PUBLIC_POSTHOG_HOST ||
                "https://us.i.posthog.com",
              defaults: "2026-08-30",
              capture_exceptions: true,
              // The app's own server shares this origin; attach distinct/session id headers to its requests.
              ...(typeof window !== "undefined"
                ? { tracing_headers: [window.location.hostname] }
                : {}),
              debug: import.meta.env.DEV,
            }}
          >
            {app}
          </PostHogProvider>
        ) : (
          app
        )}
        <Scripts />
      </body>
    </html>
  );
}
