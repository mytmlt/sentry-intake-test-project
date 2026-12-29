# Jira event matrix

## Dimensions

`jiraMatrix()` in `tools/matrix.ts` builds the Jira matrix from the constants in
`tools/types.ts`:

- Action: `created`, `updated`
- Assignment: `assigned`, `unassigned`
- Labels: `intake-test`, or no labels

That produces 2 x 2 x 2 = 8 cells:

| Action | Assignment | Labels |
| --- | --- | --- |
| `created` | `assigned` | `intake-test` |
| `created` | `assigned` | none |
| `created` | `unassigned` | `intake-test` |
| `created` | `unassigned` | none |
| `updated` | `assigned` | `intake-test` |
| `updated` | `assigned` | none |
| `updated` | `unassigned` | `intake-test` |
| `updated` | `unassigned` | none |

Each `updated` cell passes no issue key, so `update()` in `tools/jira.ts` first
creates a seed issue and then updates it. A full run creates 8 Jira issues and
updates 4 of them.

## Command

Run only the Jira matrix from the repository root:

```bash
npm run intake -- matrix jira
```

This command creates real Jira issues in the configured project. It requires
four environment variables:

- `JIRA_BASE_URL`
- `JIRA_EMAIL`
- `JIRA_API_TOKEN`
- `JIRA_PROJECT_KEY`

## When no assignee is configured

When the four required variables are set and `JIRA_ASSIGNEE_ACCOUNT_ID` is
empty, `runMatrix()` in `tools/operations.ts` skips the 4 `assigned` cells and
runs the 4 `unassigned` cells.

A missing assignee alone does not make the command fail. Each skipped cell
appears in the `skipped` output with the reason `Jira assignee is not configured.`
and a `detail` value such as `created assigned` or `updated assigned`. Because
`detail` omits labels, each `detail` value appears twice.
