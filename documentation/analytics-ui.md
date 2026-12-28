# Expense Assistant · Angular implementation

[Product flow and phases](analytics-overview.md) · [API contract and sample data](analytics-backend.md#api-contract)

**Scope** — Replace the Analytics placeholder inside Financial Overview. Keep the existing three-tab navigation, default Transactions selection and dashboard date filter independent. The examples describe planned behavior.

## Phase 1 screen

```text
Dashboard      Transactions      [Analytics]

Expense Assistant                         Demo     New chat
───────────────────────────────────────────────────────────
What would you like to know about your expenses?
[Summarize April 2026] [Show April categories]

                        Where did my money go in April 2026?

April 1–30, 2026 · All categories
You recorded 4 expenses totaling $120.00.
Food was your largest category at 62.5%.

Category                 Count            Amount      Share
Food                         2            $75.00      62.5%
Transport                    2            $45.00      37.5%

───────────────────────────────────────────────────────────
[Ask about your expenses…                            ] [↑]
```

Use the existing panel, ink, accent, canvas and line colors, rounded corners and Material icons. Keep the conversation inside one panel. Right-align user messages and left-align assistant responses. Keep the composer reachable above the phone keyboard. Only the result table may scroll horizontally.

**First interaction.** Both suggested questions submit immediately. The demo accepts the two question variants shown above and “Just show food” after an April answer. For other input, explain which sample questions work. Label the screen “Demo · Sample expenses” throughout phases 1–3. Phase 1 uses a local fixture and makes zero analytics HTTP calls. Keep downloads hidden until phase 6.

## Implementation map

| Location relative to `src/app/` | Responsibility |
| --- | --- |
| [Analytics component](../src/app/features/expense/expense-analytics/expense-analytics.component.ts) | Move inline markup to a sibling HTML file. Render the transcript, suggestions, composer and errors. Use standalone Angular components, signals, Reactive Forms and [SharedMaterialModule](../src/app/shared/shared-material.module.ts). |
| [Expense parent](../src/app/features/expense/expense.component.ts) | Provide a proposed `AnalyticsSession` service at this level. The tab switch destroys child components. The parent survives switching between Analytics and Transactions. |
| `core/models/analytics.model.ts` | Define the wire types from the [backend contract](analytics-backend.md#api-contract) and separate UI-only pending and failed states. |
| `core/services/analytics.service.ts` | Supply `sendTurn(request)` and later `download(reportId)`. Bind a fixture implementation for phase 1 and Angular HttpClient for phase 2. Use the same interface for both. |
| [Environment](../src/environments/environment.ts) and [endpoints](../src/app/core/constants/api-endpoints.constants.ts) | Add the analytics base URL and paths in phase 2. The browser needs the application URL only. |

Use one data path from day one. The demo service returns the same typed response as the future server. Avoid adding separate mock branches inside the template. Keep transcript, draft, active conversation ID, request IDs and pending work in the parent-scoped session. A page reload or leaving Expenses clears this temporary session until phase 7.

### Account 1 during development

The existing add-expense form intentionally defaults to user 1. Analytics sends the question and conversation references only. The backend resolves the local account. No chat field or URL parameter selects a user.

## Turn lifecycle

| Event | UI behavior |
| --- | --- |
| First open | Show suggestions and a labeled multiline input. Disable Send for blank text or more than 2,000 characters. |
| Submit | Trim whitespace. Enter sends, Shift+Enter inserts a line break. Ignore Enter during keyboard composition. Generate a unique request ID once, append the user's text once and clear the submitted draft. |
| Waiting | Allow drafting the next message. Disable repeated submission. Show a polite “Preparing answer…” status. Keep the request alive when switching tabs. |
| Success | Match the request and current session. Store the returned conversation ID. Replace the pending indicator with the answer. Scroll only if the reader was already near the bottom. |
| Clarification | Display the server's question and keep the conversation ID. The next message supplies the missing detail. |
| Empty result | Show the exact dates and “No expenses recorded for this period.” Display zero count and total. Omit unavailable averages and export controls. |
| Error | Keep the original message visible. Retry a network failure or timeout with the same request ID and identical body. Edited messages receive new IDs. Follow the [error rules](analytics-backend.md#errors-and-recovery). |
| New chat | Clear draft, transcript, conversation ID and selected result. Cancel the local subscription and ignore late replies from the old session. Starting over does not delete saved history. |

### Rendering rules

- Render model text with Angular text interpolation. Use Angular templates for tables, totals and file controls. Never trust markup, navigation links or actions embedded in an answer.
- Display server-supplied money in its currency and precision. A share of `0.625` displays as `62.5%`. Preserve the calendar date returned by the server across browser time zones. Avoid converting date-only strings to UTC midnight for local display.
- Use a semantic table with column headings. Give icon controls names such as “Send message” and “Download Excel”. Use a live status region for progress and completion without rereading the entire transcript.
- Show a short notice before enabling hosted chat. Suggested copy is “Your message and relevant spending summaries may be sent to our AI provider. Leave out private details.” Identify the selected provider in the deployed notice.

## Phase 1 acceptance checklist

- [ ] Opening Analytics shows the demo, and sending the April prompt renders $120.00, four transactions and both categories from the [reference fixture](analytics-backend.md#reference-fixture).
- [ ] “Just show food” displays $75.00, two transactions and a $37.50 average for April. A new chat asks for a period if the same follow-up appears without context.
- [ ] Blank, oversized and double submissions are blocked. A delayed result returns once after a tab switch. Starting over during a response leaves a clean screen.
- [ ] Fixture tests cover pending, empty, error, retry and late replies. Check at 320, 390, 820 and 1280 pixels, with keyboard-only navigation and a long unbroken word.
- [ ] Dashboard and Transactions still load and retain their existing functions. Analytics sends no provider credentials or real expense data.

## Later increments

| Phase | Angular change and test |
| --- | --- |
| 2 | Switch to the real chat endpoint with server fixtures. Verify payloads using HttpTestingController. Simulate a lost response, retry and confirm a single reply. |
| 3 | Render generated explanations for approved sample prompts. Keep the demo label and show provider unavailability clearly. |
| 4 | Add a period selector using [existing date helpers](../src/app/features/expense/expense-dashboard/dashboard-period.ts). Send explicit dates for the chosen period. Show the actual applied range on each response. Compare amounts with account 1's records. |
| 5 | Support free-form dates and follow-ups. Display both ranges and totals for comparisons. If typed dates conflict with an explicit selection, show the server's clarification. |
| 6 | Add Excel and PDF buttons to eligible results. A message such as “Export that” uses the same result reference. Fetch binary content via the application service, use a temporary object URL, then revoke it. Handle changed and expired reports. |
| 7 | Add a history list, reopen and delete actions. Render streamed text as a draft until the final structured answer arrives. Reconnect using the last event ID and deduplicate by request ID. |
| 8 | Verify browser refresh, slow connections, keyboard focus, small screens, disabled AI and server rate limits. Run the complete [end-to-end scenarios](analytics-backend.md#end-to-end-scenarios). |
