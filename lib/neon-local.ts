import { neonConfig } from '@neondatabase/serverless'

/**
 * Points the Neon driver at the local test stack (test-stack/) when
 * NEON_LOCAL_PROXY is set, e.g. "localhost:4444". Used by tests and agents to
 * run the app against a throwaway Postgres. Ignored on Vercel production, so
 * a stray variable there can never redirect real traffic.
 */
export function configureLocalNeonProxy() {
  const proxy = process.env.NEON_LOCAL_PROXY
  if (!proxy || process.env.VERCEL_ENV === 'production') return

  neonConfig.fetchEndpoint = () => `http://${proxy}/sql`
  neonConfig.wsProxy = () => `${proxy}/v2`
  neonConfig.useSecureWebSocket = false
  neonConfig.pipelineTLS = false
  neonConfig.pipelineConnect = false
}
