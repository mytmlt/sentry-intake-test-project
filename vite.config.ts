import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { intakeLabPlugin } from './tools/vite-plugin.ts'
import { contentSecurityPolicyPlugin } from './tools/content-security-policy.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [contentSecurityPolicyPlugin(env.VITE_SENTRY_DSN), react(), intakeLabPlugin(env)],
    build: {
      sourcemap: true,
    },
  }
})
