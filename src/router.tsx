import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'

import { getContext } from './integrations/tanstack-query/root-provider'

export function getRouter() {
  const context = getContext()

  const router = createTanStackRouter({
    routeTree,
    context,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    // Render errors caught by route error boundaries never reach window.onerror,
    // so report them to PostHog here (client only; server errors use posthog-node).
    defaultOnCatch: (error, errorInfo) => {
      if (typeof window === 'undefined') return
      import('posthog-js')
        .then(({ default: posthog }) => {
          if (posthog.__loaded) {
            posthog.captureException(error, {
              componentStack: errorInfo?.componentStack,
            })
          }
        })
        .catch(() => {})
    },
  })

  setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
