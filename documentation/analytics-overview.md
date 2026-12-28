# Expense Assistant · Product and delivery plan

**Status** — Proposed design for Expenses → Analytics. The tab currently shows a placeholder. The first milestone is a working demonstration with sample data.

[UI implementation guide](analytics-ui.md) · [Backend and API contract](analytics-backend.md)

## What a person can do

Ask a question about recorded expenses, see the figures behind the answer, then ask a follow-up or download the same results. Dashboard stays the place for a quick overview. Transactions stays the place to add, edit and delete records. The assistant has read-only access to spending.

### One conversation, from question to spreadsheet

> **You** — Where did my money go in April 2026?
>
> **Assistant** — You recorded four expenses totaling $120.00 from April 1–30. Food was your largest category at $75.00, or 62.5% of the total.
>
> | Category | Transactions | Amount | Share |
> | --- | ---: | ---: | ---: |
> | Food | 2 | $75.00 | 62.5% |
> | Transport | 2 | $45.00 | 37.5% |
>
> **You** — Just show food.
>
> **Assistant** — In April, you spent $75.00 on food across two transactions. The average was $37.50.
>
> **You** — Export that to Excel.
>
> **Assistant** — April 2026 · Food · 2 transactions · $75.00. **Download Excel**

These are fictional amounts. The follow-up keeps April and narrows the answer to Food. The export uses the two rows behind that answer. If someone has edited those expenses since the answer was shown, the app asks them to refresh before exporting.

## Who does what?

| Participant | Job |
| --- | --- |
| The person using the app | Chooses what to ask and whether to download a report. |
| The Analytics tab | Displays the conversation, dates, figures and download controls. Sends questions to our server. |
| Our server | Uses account 1, decides which requests are supported, calculates figures and creates files. It holds the private key used to contact the AI provider. |
| The AI provider | Interprets wording, asks for an approved calculation when needed and helps explain the result. |
| The expense database | Supplies account 1's recorded transactions to our server. |

## How an answer gets made

1. You ask a question. The app sends it to our server with a reference to the conversation.
2. The server uses account 1. If the question is ambiguous, the assistant asks for the missing detail, such as which April you meant.
3. For a question about spending, the server reads your permitted records and calculates totals, averages and category shares.
4. The assistant explains the results. The app shows the dates, currency and figures supplied by the server so you can check them.
5. A follow-up can reuse the last result. A download comes from the server's report generator.

**Scope.** All eight phases target one local developer using account 1 for chat, calculations and downloads. Multi-user sign-in and account isolation are backlog items outside this plan.

**Privacy in plain language.** The proposed hosted AI can receive what you type and the limited spending summaries needed to answer. The first live version excludes transaction notes and individual records from the material the server adds to the question. A person can still type private information into the chat. Explain this beside the input before the first live message. Saving chat history is a later feature.

## Delivery phases

Each row ends in a demonstration. Finish the demonstration before starting the next row. The first three phases use fictional data. Phases 1 and 2 work without an AI subscription or key.

| Phase | What people can try | Demonstration that completes the phase |
| --- | --- | --- |
| 1. Chat screen | Open Analytics, choose a sample question, type, retry and start over. | A clearly labeled demo shows the April example. Leaving the tab and coming back preserves the conversation. |
| 2. Connect the app and server | Send the same question through the real application connection. | The local server uses account 1 and returns the sample figures. A retry produces one answer. |
| 3. Connect the AI | Try the approved sample prompts with a hosted model in a test environment. | A generated explanation appears. A provider outage gives a recoverable message. The private key stays on the server. |
| 4. First live summary | Choose a date range and summarize local account 1 spending. | Totals agree with the underlying transactions for the same dates. Empty periods, account filtering and privacy notice pass. |
| 5. Follow-up questions | Ask for a category or compare periods in ordinary language. | “Just show food” retains April. Unclear requests get a question. Attempts to change records are declined. |
| 6. Reports | Download Excel first, then PDF. | The latest Food answer exports two rows totaling $75.00. Changed results and expired links are handled explicitly. |
| 7. History and streaming | Reopen and delete saved chats, see answers appear progressively. | A disrupted connection recovers one complete answer. Deleted conversations and their files are inaccessible. |
| 8. End-to-end checks | Exercise the complete local flow on mobile and desktop. | Figures reconcile, downloads open, failed requests recover and the rest of Expenses works with AI disabled. |

## Decisions and timing

- **Before phase 3**, choose the hosted provider, sample prompts and local usage limit.
- **In phase 4**, verify server-side date filtering for account 1. The dashboard currently filters in the browser.
- **UI and backend owners** confirm the account time zone and currency. The proposed first version uses USD and inclusive calendar dates, matching the current dashboard's currency display. Mixed currencies need separate totals.

## Where to start

Build phase 1 in the existing Analytics tab. Use the [screen checklist](analytics-ui.md#phase-1-acceptance-checklist) and the [shared example](analytics-backend.md#reference-fixture) together. The backend guide owns the request and response definitions. Agree on changes there before changing either implementation.
