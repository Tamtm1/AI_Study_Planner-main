# Timetable import latency investigation

Local investigation, 2026-11-08. No deployment or remote data writes were performed.

## Confirmed causes in the code

- Apply does not call OCR or Cloudinary upload again. It saves approved JSON.
- The UI awaited four query invalidations before displaying success and closing.
  An active slow schedule/image/task read therefore extended the save spinner.
- Success then called `handleClose`, which refuses to close while the apply mutation
  is pending. TanStack Query keeps the mutation pending during `onSuccess`.
  The success message could therefore appear with the modal still open.
- D1 merge awaited one HTTP request for each slot and another for image metadata.
- Replace normally used two requests, but a 404 from the old Worker's replace
  command triggered sequential list, delete-each, create-each and metadata calls.
  For 45 old and 45 new slots this made 93 requests, with partial-write risk.
  This branch's existence is confirmed; whether a particular user's Worker takes
  this branch requires runtime logs rather than inference from the source.

## Local measurements

Settings loaded from the local backend configuration selected SQLite. The actual
SQLite ORM apply path, tested against an isolated in-memory database with 45 slots,
took **16.3 ms** including commit (15.6 ms in the handler's own timing). It preserved
the same student's extra classes and the other student's school timetable. This
is not a measurement of an already-running user's backend process or network.

Actual Worker command with in-memory SQLite using the project migrations, 45 slots:

| Mode | Command and SQL elapsed |
| --- | ---: |
| Replace, first request | 135.4 ms |
| Merge, next request | 11.2 ms |

These include local handler work and SQL, excluding database fixture creation,
real HTTP transport, remote D1 latency, and FastAPI authentication.

Controlled comparison of the original `HEAD` apply function against the changed
function: 45 slots, image metadata, 45 existing slots for legacy replace, and a
simulated 10 ms asynchronous delay per Worker request. OS scheduling adds overhead.
All Worker requests were mocked; no external writes occurred.

| Apply implementation | Requests | Measured elapsed |
| --- | ---: | ---: |
| Original replace, current Worker | 2 | 34.6 ms |
| Original replace, old Worker fallback | 93 | 2141.7 ms |
| Original merge | 46 | 1072.1 ms |
| Batch replace | 1 | 14.4 ms |
| Batch merge | 1 | 13.6 ms |

Browser regression tests passed on desktop and mobile Chromium. After a simulated
150 ms successful write, schedule/image refetch was held unresolved. The modal
still closed and the saved schedule refreshed when reads were released. Playwright
observed the modal hidden 2627 ms and 1923 ms after the mocked response on this
machine; these figures include rendering, modal animation and test polling, and
are not direct measurements of the React close callback. Failed writes retain
the editable preview. The tests also verify apply does not trigger another scan.

## Changes and local verification

- Close and clear the modal directly on successful apply, then invalidate queries
  in the background. Keep the user cancellation guard during pending operations.
- One `/internal/schedules/school/import` command performs a single atomic D1
  batch for replace/merge and optional image metadata. Metadata failure rolls
  back the timetable; a missing command fails without deleting existing slots.
- Backend apply logs include import ID, mode, slot count, outcome and elapsed ms.
  Successful responses expose `Server-Timing: timetable_apply;dur=...` and
  `X-Timetable-Import-ID`, visible in browser DevTools. This duration starts inside
  the apply handler and excludes dependency resolution/authentication.
- Tests: backend timetable tests; Worker import transaction tests; browser import
  tests with unresolved refetch. Network timing in a real local session can be
  compared with `Server-Timing` and the matching backend import ID.

The backend and Worker changes must run together locally. An older Worker returns
a clear 503 instead of silently using the slow per-slot compatibility path.
