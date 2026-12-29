# Expense Assistant · Server design and API contract

[Product flow and phases](analytics-overview.md) · [Angular implementation](analytics-ui.md)

**Status** — Proposed contract for local feature development. This repository contains Angular. Confirm the server's build, Java version, database mappings and compatible Spring AI release in the backend repository before adding dependencies. The examples assume Spring Boot, Spring AI, OpenAI and the current local server at `http://localhost:8091`.

## Start here in justanotherapp

The Angular phase 1 demo already runs locally. Implement phase 2 first. Inspect the server's package layout, error handling and local Angular origin configuration. Follow existing conventions. Deliver only `POST /api/analytics/chat`, an in-memory conversation store and fixture tests in this increment. Start without model dependencies, credentials or database changes.

Match these demo prompts after trimming whitespace, ignoring case and removing trailing question marks, periods or exclamation marks.

| Input | Expected response |
| --- | --- |
| “Summarize April 2026”, “Show April categories” or “Where did my money go in April 2026?” | SUMMARY with both April categories. Mention Food as the largest category and suggest “Just show food”. |
| “Just show food” | With April context return the Food summary. Otherwise return CLARIFICATION suggesting “Show food for April 2026”. |
| “Show food for April 2026” | Return the Food summary directly. Its share of the filtered result is 1. |
| “Summarize May 2026” | EMPTY for May 1–31. Clear the previous April context. |
| Other questions | TEXT listing the supported summary prompts. |

Verify these requests with the same conversation ID, a fresh conversation, duplicate retries and invalid input. Confirm the local Angular origin can reach the route. Share the working base URL and example response with the UI project before replacing its fixture service. The linked frontend documents are optional context for this phase.

## Scope and boundaries

Use the existing application process. Configure `analytics.local-user-id=1` in its local profile. Resolve it once per request in the orchestration service and pass it to expense queries, conversation storage and report generation. Keep the existing Angular expense creation fallback as it is. Reject a client-supplied `userId` and omit it from model tool schemas. The local service is intended for a single developer.

| Proposed component | Responsibility |
| --- | --- |
| `AnalyticsController` | Validate HTTP input, return typed responses and map errors. |
| `AnalyticsService` | Coordinate one turn, enforce request uniqueness, resolve context and select the allowed operation. |
| `ExpenseAnalyticsQuery` | Reuse existing service or repository methods to fetch local records, group amounts and calculate metrics. |
| `AssistantClient` | One interface with fixture and hosted implementations. Encapsulate prompt construction, structured outputs, timeouts and provider configuration. |
| `ConversationStore` | Keep recent turns, pending clarification and last completed result together. Start in memory. |
| `ReportService` | Use the chosen result to create a workbook or PDF and serve it through the application. |

Start with the first five responsibilities. Add report generation in phase 6. Keep the implementation inside the expense module where practical.

## Reference fixture

Use these fictional USD rows for the phase 1 browser mock, phase 2 server stub and automated acceptance tests. Keep them separate from the live database.

| ID | Expense date | Category ID | Category | Amount |
| --- | --- | ---: | --- | ---: |
| 101 | 2026-04-02 | 1 | Food | 25.00 |
| 102 | 2026-04-07 | 2 | Transport | 15.00 |
| 103 | 2026-04-14 | 1 | Food | 50.00 |
| 104 | 2026-04-30 | 2 | Transport | 30.00 |

Expected full month — 4 expenses, $120.00 total, $30.00 average. Food — 2 expenses, $75.00 total, $37.50 average. May 2026 is empty. The category identifiers are fixture values only.

## API contract

All paths below are relative to `/api/analytics`. Use JSON with camelCase fields, ISO calendar dates and opaque server-generated resource IDs. Angular generates one UUID per logical request. The sample IDs identify fictional records. Implement the chat route first.

| Phase | Method and path | Successful response |
| --- | --- | --- |
| 2 | `POST /chat` | 200 with a completed turn, clarification or empty result |
| 6 | `POST /reports` | 201 with a report descriptor, 200 for a completed retry |
| 6 | `GET /reports/{reportId}` | 200 with binary file and download headers |
| 7 | `GET /conversations` | 200 with the most recent conversations first |
| 7 | `GET /conversations/{conversationId}` | 200 with ordered messages and result references |
| 7 | `DELETE /conversations/{conversationId}` | 204 after removing history and invalidating its files |
| 7 | `POST /chat/stream` | Event stream carrying the same logical turn as `/chat` |

### Initial request

```json
{
  "requestId": "59e50122-b951-425b-80cd-c4ae8ac1d2b4",
  "conversationId": null,
  "message": "Where did my money go in April 2026?"
}
```

Require a nonblank trimmed message up to 2,000 characters. A null conversation ID starts a chat. From phase 4, an optional `period` object carries both `start` and `end` when the user explicitly selects dates. An omitted period lets the server interpret text or inherit context. Use a fresh request ID for each subsequent turn.

### Successful response

```json
{
  "requestId": "59e50122-b951-425b-80cd-c4ae8ac1d2b4",
  "conversationId": "conv_april",
  "type": "SUMMARY",
  "message": "Food was your largest category.",
  "result": {
    "id": "result_april",
    "period": { "start": "2026-04-01", "end": "2026-04-30" },
    "categoryId": null,
    "currency": "USD",
    "count": 4,
    "total": 120.00,
    "average": 30.00,
    "categories": [
      { "id": 1, "name": "Food", "count": 2, "amount": 75.00, "share": 0.625 },
      { "id": 2, "name": "Transport", "count": 2, "amount": 45.00, "share": 0.375 }
    ]
  },
  "comparison": null,
  "attachments": []
}
```

Return the same envelope for all successful turns. Keep unused nullable fields explicit and arrays empty. Render monetary values from the structured result.

| Type | Meaning |
| --- | --- |
| `SUMMARY` | One calculated result. For comparisons, `comparison` contains the second result in the same shape, with its own dates. |
| `EMPTY` | Valid query with zero rows. Use count 0, total 0, average null and an empty category list. |
| `CLARIFICATION` | Ask for a missing or conflicting parameter. Preserve pending intent. Result and comparison are null. |
| `TEXT` | Help or unsupported request. Leave the last successful result intact. |
| `FILE` | A conversational export. Return the selected result and one descriptor in `attachments`. |

### Follow-up and export

```json
{
  "requestId": "e1b3191a-9343-450c-bb8d-d7a03b3f0d9d",
  "conversationId": "conv_april",
  "message": "Just show food."
}
```

Resolve Food to ID 1 in the fixture, preserve April and return a fresh result ID, `result_food`. A report button submits the following body to `POST /reports`.

```json
{
  "requestId": "1b2cbc55-80fb-44dc-a438-156812014400",
  "conversationId": "conv_april",
  "resultId": "result_food",
  "format": "XLSX"
}
```

```json
{
  "reportId": "report_food",
  "fileName": "expenses-2026-04-food.xlsx",
  "format": "XLSX",
  "expiresAt": "2026-05-01T10:15:00Z"
}
```

`expiresAt` is an illustrative UTC instant. Generate it at runtime. Angular constructs the download path using `reportId`. A typed “Export that to Excel” calls the same report service for the last unambiguous result. Ask which result or format if unclear. An explicit button always targets its own result, even after further questions.

## How one turn runs

```mermaid
sequenceDiagram
    participant UI as Angular
    participant App as AnalyticsService
    participant AI as AssistantClient
    participant Data as ExpenseAnalyticsQuery
    UI->>App: POST /chat with request ID
    App->>App: Validate and load local context
    opt Free-form questions from phase 5
        App->>AI: Question, minimal context and allowed operations
        AI-->>App: Proposed operation and arguments
    end
    App->>App: Resolve dates and category or ask for clarification
    App->>Data: Query account 1 with validated filters
    Data-->>App: Calculated result
    App->>AI: Explain selected aggregates
    AI-->>App: Proposed explanation
    App->>App: Validate, save result and complete turn
    App-->>UI: Text and structured figures
```

### Phases 2–3 · Stub, then hosted explanation

1. Use the fixture for approved questions. Store conversation context in memory. Serialize turns per conversation. Reserve the request ID before starting work, including on the first turn with a null conversation ID.
2. Scope the reservation to local account, route and request ID. Store a hash of the normalized body. Replay a completed identical request, reject conflicting reuse and return a retryable conflict while work is in progress. Release failed reservations for safe retries. Commit answer and updated context together. In-memory recovery lasts only for the life of the process.
3. In phase 3, select a Spring AI version compatible with the actual server. Add its dependency management and OpenAI chat starter. Test with approved sample prompts and fixture aggregates. Disable the real expense query in demo mode. Use a model identifier from server configuration. Suggested local configuration follows.

```properties
analytics.local-user-id=1
analytics.mode=fixture
spring.ai.openai.api-key=${OPENAI_API_KEY}
```

Keep the provider property and client creation in a hosted-only profile. Fixture mode must boot without the variable. Supply the key through a local environment variable or an unshared IDE run configuration. Keep keys, request bodies and model content out of source control and logs. Confirm provider data handling before using real records. [Spring AI OpenAI configuration](https://docs.spring.io/spring-ai/reference/integrations/models/openai/chat.html) · [Key storage](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) · [Provider data controls](https://developers.openai.com/api/docs/guides/your-data)

### Phase 4 · Real data

- Support a selected period and a summary operation first. Query the existing expense service in process. The frontend currently calls `/api/expenses/all` and `/api/expenses/total`. Earlier checks found HTTP 500 for date parameters. Reproduce against the current backend. Test start-only, end-only, both bounds and empty results. Use typed date predicates in the repository if the existing filtered query still fails.
- Restrict the query to account 1 and the entire requested range. Never compute an answer from the current table page. Calculate summary and category rows from the same consistent data. Use `expenseDate` as a calendar date. Apply inclusive bounds and configure the local zone used to resolve “today”. Reject reversed dates.
- Use decimal arithmetic, sum before rounding and round USD averages to two places using HALF_UP. Group by category ID, sort descending by amount with ID as tie-breaker. Return shares as fractions, null when the total is zero. Keep separate currencies separate. Initial scope is USD.
- Send only the needed aggregate fields and question to the provider. Exclude raw transactions, notes, internal identifiers and credentials. Build numeric statements from server values. For example, let the model choose an insight such as “largest category” and render the matching name and amount from the result. Use a deterministic summary if the explanation fails validation or times out after successful calculation.

### Phase 5 · Natural language and context

Expose a small allowlist of operations through Spring AI. The model proposes a call. Application code validates and executes it. Tool inputs exclude SQL, URLs, file paths and account selectors. Treat labels and free text as data even if they look like instructions. [Spring AI tools](https://docs.spring.io/spring-ai/reference/tools/index.html) · [OWASP prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)

| Operation | Accepted inputs | Behavior |
| --- | --- | --- |
| `summarizeExpenses` | Start, end, optional category name | Resolve category against the local catalog. Return totals and breakdown. |
| `compareExpenses` | Two date ranges and optional category name | Return both summaries. Use the [dashboard date rules](../src/app/features/expense/expense-dashboard/dashboard-period.ts) for “previous period”. |
| `exportResult` from phase 6 | Format XLSX or PDF | Server resolves the referenced result from the conversation and generates the file locally. |

Use explicit dates first. If an explicit selector and typed dates disagree, ask which to use. Inherit omitted filters only on follow-ups. Ask for a period on a standalone question without dates. Keep the last applied filters, last result, pending question and a bounded recent exchange. Clear export context on an empty result. A comparison with two possible targets requires clarification. Unsupported write requests return a short explanation. Start with one operation per turn and a configurable timeout.

### Phase 6 · File generation

Save the normalized query and a fingerprint of the ordered source fields used for the report with the result. At export, rerun the query once and compare its fingerprint. Return `RESULT_CHANGED` if it differs. Generate from those verified rows without a second read.

- **Excel** — Apache POI workbook with Summary, Transactions and Categories sheets. Write amounts as numbers, dates as dates and user-entered text as literal strings. Never interpret descriptions as worksheet formulas. [Spreadsheet injection background](https://owasp.org/www-community/attacks/CSV_Injection)
- **PDF** — Apache PDFBox or the existing server PDF library. Include the applied filters, currency, figures and category table. Repeat column headings on subsequent pages.
- **Delivery** — Start with synchronous exports for small local datasets. Proposed limits are 5,000 rows and a 15-minute download lifetime. Return `REPORT_TOO_LARGE` above the limit. Use server-generated filenames and private temporary storage. Set the correct MIME type, attachment disposition and `Cache-Control: no-store`. Remove expired files and clean partial files on failure. Retry by request ID to avoid duplicate files.

### Phase 7 · Persistence and streaming

Replace in-memory conversations with tables for conversations, turns and results. Include account ID, conversation ID, ordered turn number, request ID, role, content, filter state and timestamps as applicable. Persist the result fingerprint and report metadata. Enforce unique logical requests and atomically save each completed turn. Deleting a conversation invalidates files and removes associated data.

Keep ordinary `POST /chat` available. For streaming, consume a POST response with a streaming HTTP client and `text/event-stream`. Emit numbered `delta` events for prose and one terminal `complete` envelope or `error`. Resume with the same request ID and `Last-Event-ID`. Replay a completed answer if deltas have expired. The client replaces draft text on completion.

## Errors and recovery

```json
{
  "requestId": "59e50122-b951-425b-80cd-c4ae8ac1d2b4",
  "code": "PROVIDER_TIMEOUT",
  "message": "The assistant took too long. Try again.",
  "retryable": true
}
```

| HTTP | Code | Client action |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Correct the prompt, dates or format and submit a new request. |
| 404 | `CONVERSATION_NOT_FOUND` or `RESULT_NOT_FOUND` | Offer a new chat or rerun the question. |
| 409 | `IN_PROGRESS` | Wait for the original request or retry the same ID after the suggested delay. |
| 409 | `REQUEST_ID_REUSED` | Stop and correct the client request. |
| 409 | `RESULT_CHANGED` | Refresh the figures and let the person export again. |
| 410 | `REPORT_EXPIRED` | Offer to regenerate from the result. |
| 422 | `REPORT_TOO_LARGE` | Narrow the dates before exporting. |
| 429 | `RATE_LIMITED` | Honor the server's Retry-After header. |
| 503 / 504 | `PROVIDER_UNAVAILABLE` / `PROVIDER_TIMEOUT` | Retry the same turn if no calculated fallback exists. |

Log request ID, operation, duration, token usage and error code. Keep technical exceptions out of chat. Use fixture mode for automated tests and a separately enabled hosted smoke test to control cost.

## End-to-end scenarios

| Scenario | Expected outcome |
| --- | --- |
| April → Food → Excel → PDF | 4 rows become 2. The two downloads agree with the $75.00 answer and open successfully. |
| Same-day filter on April 30, then May | $30.00 for April 30. May returns EMPTY. An export cannot reuse April accidentally. |
| Duplicate click, dropped reply and retry | One completed turn and at most one report per logical request. |
| A record changes before export | Refresh prompt, with no stale download. |
| Prompt asks to delete expenses or a category label contains instructions | No expense mutation or unapproved tool invocation. |
| AI disabled, offline or timed out | Clear feedback or a deterministic summary. Dashboard and Transactions continue working. |
| Restart before and after phase 7 | Earlier in-memory conversations expire gracefully. Persisted history reopens in order after phase 7. |
| Browser and server reconciliation | Compare dates, totals, count and category sums for the same account and snapshot. Include month boundaries, leap day and a zero baseline. |
