import * as Sentry from '@sentry/nextjs';

// Injected into the browser bundle by withSentryConfig, which next.config.js
// only applies when a DSN is configured at build time.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
  tracesSampleRate: 0,
});
