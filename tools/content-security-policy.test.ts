import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { build, createServer, preview } from 'vite'

const header = 'Content-Security-Policy'
const ingestOrigin = 'https://o123.ingest.us.sentry.io'
const browserDsn = 'https://test-key:unused@o123.ingest.us.sentry.io/456'

afterEach(() => vi.unstubAllEnvs())

describe('Content Security Policy', () => {
  it('adds a per-response policy to dev HTML, static assets, and API responses', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', browserDsn)
    const cacheDir = await mkdtemp(join(tmpdir(), 'intake-csp-dev-'))
    const server = await createServer({ cacheDir, server: { host: '127.0.0.1', port: 0 } })
    try {
      await server.listen()
      const url = server.resolvedUrls!.local[0]
      const [first, second, asset, api, error] = await Promise.all([
        fetch(url),
        fetch(url),
        fetch(new URL('favicon.svg', url)),
        fetch(new URL('api/intake/status', url)),
        fetch(new URL('api/intake/unknown', url)),
      ])

      expect([first.status, second.status, asset.status, api.status, error.status])
        .toEqual([200, 200, 200, 200, 404])
      for (const response of [first, second, asset, api, error]) {
        const policy = response.headers.get(header)
        expect(policy).toContain(`connect-src 'self' ${ingestOrigin};`)
        expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|test-key|unused/)
      }

      const firstPolicy = first.headers.get(header)!
      const secondPolicy = second.headers.get(header)
      expect(firstPolicy).not.toBe(secondPolicy)
      const nonce = firstPolicy.match(/script-src 'self' 'nonce-([^']+)'/)?.[1]
      expect(nonce).toBeTruthy()
      expect(firstPolicy).toContain(`style-src 'self' 'nonce-${nonce}'`)

      const html = await first.text()
      expect(html).toContain(`http-equiv="${header}" content="${firstPolicy.split('; frame-ancestors')[0]}"`)
      expect(html).toContain(`<script type="module" nonce="${nonce}">`)
      expect(html).toContain(`property="csp-nonce" nonce="${nonce}"`)
      await Promise.all([second, asset, api, error].map((response) => response.arrayBuffer()))
    } finally {
      await server.close()
      await rm(cacheDir, { recursive: true, force: true })
    }
  })

  it('uses the built policy for preview HTML, assets, and API responses', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'intake-csp-'))
    try {
      vi.stubEnv('VITE_SENTRY_DSN', browserDsn)
      await build({ build: { outDir, sourcemap: false }, logLevel: 'silent' })
      vi.stubEnv('VITE_SENTRY_DSN', 'https://another-key@other.example/123')
      const server = await preview({
        build: { outDir },
        preview: { host: '127.0.0.1', port: 0 },
      })
      try {
        const url = server.resolvedUrls!.local[0]
        const page = await fetch(url)
        const html = await page.text()
        const metaPolicy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
        expect(metaPolicy).toContain("script-src 'self'; style-src 'self';")
        expect(metaPolicy).toContain(`connect-src 'self' ${ingestOrigin};`)
        expect(metaPolicy).not.toMatch(/nonce-|unsafe-inline|unsafe-eval|test-key|unused/)
        for (const path of ['', 'favicon.svg', 'api/intake/status']) {
          const response = await fetch(new URL(path, url))
          expect(response.status).toBe(200)
          expect(response.headers.get(header)).toBe(`${metaPolicy}; frame-ancestors 'none'`)
          await response.arrayBuffer()
        }
      } finally {
        await server.close()
      }
    } finally {
      await rm(outDir, { recursive: true, force: true })
    }
  })
})
