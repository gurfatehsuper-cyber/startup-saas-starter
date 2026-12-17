<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All financial math lives in `src/lib/finance.ts` as pure functions covered by `src/test/finance.test.ts`; UI and AI code call it and never recompute metrics. Why: numbers must be tested and identical everywhere.
- Computed metrics are never stored; the database keeps only the inputs a user entered. Why: avoids stale results when formulas change.
- Property and profile reads/writes go through `requireSupabaseAuth` server functions in `src/lib/*.functions.ts` with zod schemas from `src/lib/property-schema.ts`. Why: validation and plan limits are enforced on the server.
- Signed-in pages live under `src/routes/_authenticated/`; its `route.tsx` holds the app shell and navigation.
- Colors, fonts and shadows are tokens in `src/styles.css` (navy, emerald); the Google sign-in button is the only place with hard-coded brand colors.
- Signup password feedback and validation use `src/lib/password-policy.ts`, tested in `src/test/password-policy.test.ts`; do not apply new-password rules to existing-user sign-in. Why: one policy avoids inconsistent checks and preserves access for existing accounts.
- AI model calls live in `src/lib/*.server.ts` and use the `@lovable.dev/ai-gateway` SDK; the prompt gets only user-entered inputs plus metrics from `finance.ts`, and the AI returns words, never figures the UI displays. Why: numbers must come from tested logic and the AI must not invent data.
- A saved AI report stores a snapshot of the inputs it was written from; figures beside it are recomputed from that snapshot. Why: the report must match the numbers it describes even after the property is edited.
- Row-to-DTO mappers shared by several server functions live in plain files such as `src/lib/property-row.ts`. Why: a handler must not call another server function.
- Head tags for signed-in pages come from `appHead` in `src/lib/head.ts`.
- The figures an AI report may quote come from `reportFacts` in `src/lib/report-facts.ts`; `writeReport` rejects a draft whose dollar amounts or percentages are not in that list (`unsupportedFigures`, tested in `src/test/report-facts.test.ts`). Why: the AI's wording must match the calculator.
- Report fields added after launch are optional in `reportContentSchema` and required in `writtenReportSchema`. Why: older saved reports must keep opening.
- Never put an `sr-only` element inside a horizontally scrolling table; label the cell with `aria-label`. Why: the absolutely positioned element widens the whole page on phones.
- What each plan allows lives in `src/lib/plans.ts`, tested in `src/test/plans.test.ts`; server functions enforce it and pages only read it to explain a lock. Why: limits must not be bypassable from the browser or drift between pages.
- Payments use Paddle through `src/lib/paddle.server.ts`; the test/live environment comes from `getPaddleEnvironment` in `src/lib/paddle-env.ts`, never from a value the browser sends. Why: a visitor must not unlock a plan with a test subscription.
- The `subscriptions` table is written only by the signed payment webhook; `billing.server.ts` derives paid access via `highestPlan`, with complimentary Premium access for an authenticated caller's protected `user_roles` owner role. Roles are never user-writable and do not bypass customer-data policies. Why: owner access must not fabricate payments or expose other users' data.
- The AI assistant has one owner-scoped saved conversation per property; `/api/assistant` verifies the bearer session and Premium plan, and validates AI-quoted figures against `reportFacts`. Why: private history and paid access must hold outside the UI.
- Browser PDF exports are prepared as Blobs before the visitor clicks Download, using `deliverFile`. Why: preserving the click's user activation keeps phone downloads working.
- Account emails (confirm sign-up, password reset) are rendered from `src/lib/email-templates/` by the signed route `src/routes/lovable/email/auth/webhook.ts` and sent through Lovable managed email; never add email queues, tables or cron jobs. Why: delivery, retries and suppression are handled by the platform.
