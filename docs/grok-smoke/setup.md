# Local setup

Run these steps from the repository root to install dependencies and start the
app locally.

## 1. Install dependencies

```bash
npm install
```

## 2. Create the environment file

```bash
cp .env.example .env.local
```

Copying `.env.example` overwrites an existing `.env.local` file.

Fill in the values you need in `.env.local`. The app starts with blank service
values, but Sentry reporting and the Jira and Sentry generators need
configuration.

> **Warning:** Do not commit `.env.local` to Git. It can hold API tokens and
> other credentials. `.gitignore` already excludes `.env.local`.

## 3. Start the app

```bash
npm run dev
```

The `dev` npm script runs `vite`. Open the URL printed in the terminal.

## Further reference

See the [README](../../README.md) for the full environment variable reference,
CLI usage, and Jira or Sentry setup.
