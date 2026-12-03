import { AsyncLocalStorage } from 'node:async_hooks'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

const header = 'Content-Security-Policy'
const noncePlaceholder = '__VITE_CSP_NONCE__'

function sentryOrigin(dsn: string | undefined): string | undefined {
  if (!dsn?.trim()) return

  let url: URL
  try {
    url = new URL(dsn.trim())
  } catch {
    return
  }

  if (
    (url.protocol === 'https:' || url.protocol === 'http:') &&
    url.username &&
    /\/\d+$/.test(url.pathname) &&
    /^[\w.\-:[\]]+$/.test(url.host)
  ) {
    return url.origin
  }
}

export function contentSecurityPolicyPlugin(dsn: string | undefined): Plugin {
  const origin = sentryOrigin(dsn)
  const requestNonce = new AsyncLocalStorage<string>()

  function policy(nonce?: string): string {
    const localResources = nonce ? `'self' 'nonce-${nonce}'` : "'self'"
    return [
      "default-src 'none'",
      `script-src ${localResources}`,
      `style-src ${localResources}`,
      "img-src 'self'",
      `connect-src 'self'${origin ? ` ${origin}` : ''}`,
      "base-uri 'none'",
      "form-action 'self'",
    ].join('; ')
  }

  return {
    name: 'content-security-policy',
    enforce: 'pre',
    config(_config, { command, isPreview }) {
      if (command === 'serve' && !isPreview) {
        return { html: { cspNonce: noncePlaceholder } }
      }
    },
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        const nonce = randomBytes(18).toString('base64')
        res.setHeader(header, `${policy(nonce)}; frame-ancestors 'none'`)
        requestNonce.run(nonce, next)
      })

      // Replace the placeholder after Vite adds nonce attributes for scripts and HMR styles.
      const transformIndexHtml = server.transformIndexHtml.bind(server)
      server.transformIndexHtml = async (url, html, originalUrl) => {
        const transformed = await transformIndexHtml(url, html, originalUrl)
        const nonce = requestNonce.getStore()
        return nonce ? transformed.replaceAll(noncePlaceholder, nonce) : transformed
      }
    },
    async configurePreviewServer(server) {
      // The bundle's Sentry DSN comes from the build environment.
      const { root, build } = server.config
      const html = await readFile(resolve(root, build.outDir, 'index.html'), 'utf8')
      const builtPolicy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
      server.middlewares.use((_req, res, next) => {
        res.setHeader(header, `${builtPolicy ?? policy()}; frame-ancestors 'none'`)
        next()
      })
    },
    transformIndexHtml(html) {
      return html.replace('%CONTENT_SECURITY_POLICY%', policy(requestNonce.getStore()))
    },
  }
}
