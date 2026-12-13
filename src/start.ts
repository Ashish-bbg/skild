import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from '@tanstack/react-start'

import { clerkMiddleware } from '@clerk/tanstack-react-start/server'

const csrfMiddleware = createCsrfMiddleware({
  filter: (context) => context.handlerType === 'serverFn',
})

// Emits one PostHog log line (non-blocking) the first time the server handles a request.
const postHogLogsMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    const { logServerStarted } = await import('#/utils/posthog-logger')
    logServerStarted()
  } catch {
    // Logging must never affect request handling.
  }
  return next()
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, clerkMiddleware(), postHogLogsMiddleware],
}))
