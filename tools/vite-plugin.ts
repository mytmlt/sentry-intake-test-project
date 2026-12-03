import { configSecrets, parseConfig } from './config.ts'
import { assembleDeps } from './deps.ts'
import { handleIntakeHttp } from './http-api.ts'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, PreviewServer, ViteDevServer } from 'vite'

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString('utf8')
}

function pathnameOf(url: string | undefined): string {
  if (!url) {
    return ''
  }
  const q = url.indexOf('?')
  return q === -1 ? url : url.slice(0, q)
}

export function intakeLabPlugin(
  env: Record<string, string | undefined>,
): Plugin {
  function configureServer(server: ViteDevServer | PreviewServer) {
    for (const warning of parseConfig(env).warnings) {
      server.config.logger.warn(`[intake-lab] ${warning}`)
    }
    server.middlewares.use(createIntakeMiddleware(env))
  }

  return {
    name: 'intake-lab',
    configureServer,
    configurePreviewServer: configureServer,
  }
}

export function createIntakeMiddleware(
  env: Record<string, string | undefined>,
) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    const path = pathnameOf(req.url)
    if (!path.startsWith('/api/intake')) {
      next()
      return
    }

    const method = req.method ?? 'GET'
    const rawBody = method === 'POST' ? await readBody(req) : ''
    const { config, deps } = assembleDeps(env)
    const result = await handleIntakeHttp(
      method,
      path,
      rawBody,
      deps,
      configSecrets(config),
    )

    res.statusCode = result.status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(result.body, null, 2))
  }
}
