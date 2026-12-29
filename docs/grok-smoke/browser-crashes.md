# Browser crash scenarios

## Start the lab

Run these commands from the repository root:

```bash
npm install
npm run dev
```

Open the URL that Vite prints. You do not need `.env.local` to trigger and
inspect a crash locally.

## Find and trigger a crash

Scroll to **Browser crash scenarios**. Each card displays a title, a
description, and a source path with a **Copy path** button.

Click **Trigger error** on a card to run that scenario. For example, clicking
**Trigger error** on **Format tax** throws a `TypeError` and prints the error
name and message in the result area below the cards. The app catches the error,
so the page stays usable.

## Sentry delivery

Without `VITE_SENTRY_DSN`, the result area appends `Not sent. Missing DSN.` and
the error stays local.

When `VITE_SENTRY_DSN` is set in `.env.local`, clicking **Trigger error** sends
the exception to that Sentry project. See the [README](../../README.md) for
environment setup. Do not commit `.env.local`.

## Where the scenarios live

Scenario modules live in `src/scenarios/*.ts`. Each scenario exports `meta` and
`run()`.

- `src/scenarios/index.ts` discovers the scenario modules. It is not a scenario.
- `src/scenarios/types.ts` defines the scenario types. It is not a scenario.
- `src/App.tsx` renders the scenario cards and handles clicks.

## Why some scenarios do not appear

`loadActiveScenarios()` in `src/scenarios/index.ts` hides any module whose
`meta.resolved` is `true`. Currently `applyCoupon.ts` and
`loadCustomerProfile.ts` are resolved and hidden from the lab.

Check the **Browser crash scenarios** section in the running lab for the current
list of active scenarios.
