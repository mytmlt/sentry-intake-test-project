# Repository checks

## Local verification commands

Run these commands from the repository root after installing dependencies with
`npm ci`.

```bash
npm run build
npm run lint
npm test
```

| Check | Command | Script | Coverage |
| --- | --- | --- | --- |
| Build | `npm run build` | `tsc -b && vite build` | Type-checks the project references, then builds the Vite app |
| Lint | `npm run lint` | `oxlint` | Applies the rules in `.oxlintrc.json` |
| Test | `npm test` | `vitest run` | Runs `tools/**/*.test.ts` once in the Node environment |

## Pull request CI

`.github/workflows/pr-build.yml` runs only `npm run build` on pull requests,
using Node 22. Run `npm run lint` and `npm test` locally before opening or
updating a pull request.
