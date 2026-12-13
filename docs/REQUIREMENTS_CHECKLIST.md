# Assessment requirements status

| Requirement | Status | Evidence |
|---|---|---|
| Node.js, TypeScript, Express | PASS | `backend/src` |
| Persistent MongoDB | PASS | Mongoose models and `MONGODB_URI` |
| Registration, login, JWT, roles | PASS | `backend/src/routes/auth.ts`, `middleware/auth.ts` |
| Admin event lifecycle and seats | PASS | `backend/src/routes/events.ts`, `AdminEvents.tsx` |
| Public event discovery and search filters | PASS | Guest listing, category/text/date/price filters, end-date inclusivity, and invalid ranges checked in API/browser |
| Booking quantity and price snapshot | PASS | transactional booking route and event feed |
| Owner cancellation and restoration | PASS | `backend/src/routes/bookings.ts` |
| Automated tests | PASS | 9 API boundary, filter, authorization, and malformed-id tests; transactional booking flows also exercised against Atlas with disposable records |
| Screenshots, test report, interview guide | NOT STARTED | manual deliverables remain |
| Complete AI conversation history | NOT STARTED | add unedited exports under `prompts/` before submission |
