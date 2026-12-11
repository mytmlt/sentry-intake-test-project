import { describe, expect, it } from 'vitest'
import { parseConfig } from './config.ts'
import { handleIntakeHttp } from './http-api.ts'
import type { IntakeDeps } from './operations.ts'
import type { SentryEventResult } from './types.ts'

const emptyDeps = {
  config: parseConfig({}),
  jira: {
    create: async () => {
      throw new Error('not used')
    },
    update: async () => {
      throw new Error('not used')
    },
  },
  sentry: {
    create: async () => {
      throw new Error('not used')
    },
    regress: async () => {
      throw new Error('not used')
    },
    assign: async () => {
      throw new Error('not used')
    },
  },
} satisfies IntakeDeps

describe('handleIntakeHttp', () => {
  it('wraps status in data for GET /api/intake/status', async () => {
    const result = await handleIntakeHttp(
      'GET',
      '/api/intake/status',
      '',
      emptyDeps,
    )
    expect(result).toEqual({
      status: 200,
      body: {
        data: expect.objectContaining({
          readiness: expect.objectContaining({
            jira: false,
            sentryCapture: false,
          }),
        }),
      },
    })
  })

  it('wraps the run result in data for POST /api/intake/run', async () => {
    const event: SentryEventResult = {
      source: 'sentry',
      action: 'created',
      level: 'error',
      fingerprintId: 'abcd',
      eventIds: ['evt-1'],
      issueId: '1',
    }
    const deps: IntakeDeps = {
      ...emptyDeps,
      config: parseConfig({ SENTRY_DSN: 'https://abc@o0.ingest.sentry.io/1' }),
      sentry: {
        ...emptyDeps.sentry,
        async create() {
          return event
        },
      },
    }
    const result = await handleIntakeHttp(
      'POST',
      '/api/intake/run',
      JSON.stringify({ kind: 'sentry.create', level: 'error' }),
      deps,
    )
    expect(result).toEqual({ status: 200, body: { data: event } })
  })

  it('redacts secrets from errors', async () => {
    const deps: IntakeDeps = {
      ...emptyDeps,
      config: parseConfig({
        JIRA_BASE_URL: 'https://example.atlassian.net',
        JIRA_EMAIL: 'dev@example.com',
        JIRA_API_TOKEN: 'jira-secret-token',
        JIRA_PROJECT_KEY: 'SHOP',
      }),
      jira: {
        async create() {
          throw new Error('failed with jira-secret-token')
        },
        async update() {
          throw new Error('not used')
        },
      },
    }
    const result = await handleIntakeHttp(
      'POST',
      '/api/intake/run',
      JSON.stringify({
        kind: 'jira.create',
        labels: ['intake-test'],
        assignment: 'unassigned',
      }),
      deps,
      ['jira-secret-token'],
    )
    expect(result.status).toBe(500)
    expect(result.body).toEqual({ error: 'failed with ***' })
  })
})
