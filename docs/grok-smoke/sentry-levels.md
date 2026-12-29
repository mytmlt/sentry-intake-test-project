# Supported Sentry event levels

The intake CLI supports these Sentry event levels:

- `fatal`
- `error`
- `warning`
- `info`
- `debug`

## Example command

```bash
npm run intake -- sentry create --level error
```

The `--level` flag accepts any of the listed levels and defaults to `error`.

This example is for reference only. Running it sends a real event when a Sentry
DSN is configured.
