# Test report

Unedited output of `npx vitest run --coverage --reporter=verbose` on 13 December 2026
(Windows 10, Node.js 26, PostgreSQL 17). Only the local folder path was removed.

| Suite | Tests | Passed | Statement coverage |
|---|---|---|---|
| Backend | 108 | 108 | 97.31% |
| Frontend | 36 | 36 | 99.73% |

Backend tests send real HTTP requests to the app and use a real PostgreSQL database.
Frontend tests drive the whole app through its UI with a fake server behind `fetch`.

## Backend

```text
RUN  v3.2.7
      Coverage enabled with v8

 ✓ tests/events.test.ts > authentication > rejects a missing, malformed or forged token 317ms
 ✓ tests/events.test.ts > authentication > rejects an expired token 60ms
 ✓ tests/events.test.ts > authentication > rejects the token of a user who no longer exists 82ms
 ✓ tests/events.test.ts > authentication > keeps regular users out of every admin endpoint 98ms
 ✓ tests/events.test.ts > POST /api/events > creates an event with every required attribute 70ms
 ✓ tests/events.test.ts > POST /api/events > rejects an event code that exists, ignoring case and spaces 81ms
 ✓ tests/events.test.ts > POST /api/events > rejects code = "has spaces" 106ms
 ✓ tests/events.test.ts > POST /api/events > rejects name = "" 69ms
 ✓ tests/events.test.ts > POST /api/events > rejects venue = undefined 57ms
 ✓ tests/events.test.ts > POST /api/events > rejects category = "wedding" 58ms
 ✓ tests/events.test.ts > POST /api/events > rejects startsAt = "tomorrow" 57ms
 ✓ tests/events.test.ts > POST /api/events > rejects startsAt = "2030-06-01T11:59:59.000Z" 68ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = -1 59ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = 10.999 63ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = "10" 59ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = 1.5 69ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = -1 59ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = 1000001 66ms
 ✓ tests/events.test.ts > GET /api/events > lists upcoming events, soonest first 72ms
 ✓ tests/events.test.ts > GET /api/events > drops an event at the moment it starts 66ms
 ✓ tests/events.test.ts > PUT /api/events/:id > updates the supplied details and keeps the rest 72ms
 ✓ tests/events.test.ts > PUT /api/events/:id > lets an event keep its own code 65ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects a code used by another event 76ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects invalid details, a past date and an empty update 223ms
 ✓ tests/events.test.ts > PUT /api/events/:id > answers 404 for id 00000000-0000-4000-8000-000000000000 60ms
 ✓ tests/events.test.ts > PUT /api/events/:id > answers 404 for id not-a-uuid 60ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > removes the event and frees its code 72ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > answers 404 for an unknown or already deleted event 84ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > adds to the seats available 66ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = 0 70ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = -5 60ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = 2.5 69ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = "50" 65ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = undefined 67ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects a total above the seat limit 60ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > answers 404 for an unknown event 64ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > stores a confirmed booking with every required attribute 215ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking exactly the seats that are left 85ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = 0 and leaves the seats alone 67ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = -1 and leaves the seats alone 78ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = 1.5 and leaves the seats alone 67ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = "2" and leaves the seats alone 73ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = true and leaves the seats alone 67ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = null and leaves the seats alone 68ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = undefined and leaves the seats alone 75ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects more tickets than seats and leaves the seats alone 70ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > says when an event is sold out 71ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking until the event starts, and not from that moment on 82ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > answers 404 for an unknown or deleted event 81ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > requires login 76ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > never oversells when many people book at the same moment 220ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > lists only my bookings, newest first 102ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > keeps the price paid when the event price changes later 88ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > requires login 61ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > marks the booking as cancelled and returns its seats 79ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > cannot be done twice 93ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > returns the seats once when cancelled twice at the same moment 143ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused to anyone else, even an admin 91ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused once the event has started 72ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > answers 404 for an unknown booking 74ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > is refused while someone holds tickets 89ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > is allowed once they are cancelled, and the history keeps the event 78ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by no filters 221ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by part of the name, any case 78ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by part of the venue 72ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by category 83ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by earliest date 67ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by latest date, including that whole day 77ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by exact instants 79ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by inclusive price range 69ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by several filters together 76ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by blank filters, as sent by an empty form 67ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by no match 83ms
 ✓ tests/search.test.ts > GET /api/events/search > treats % and _ as ordinary characters 73ms
 ✓ tests/search.test.ts > GET /api/events/search > never returns events that have started 76ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad category: {"category":"wedding"} 73ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateFrom: {"dateFrom":"soon"} 64ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateFrom: {"dateFrom":"2030-02-31"} 80ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad minPrice: {"minPrice":"cheap"} 70ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad maxPrice: {"maxPrice":"-1"} 72ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateTo: {"dateFrom":"2030-07-10","dateTo":"2030-07-01"} 74ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad maxPrice: {"minPrice":"500","maxPrice":"100"} 65ms
 ✓ tests/search.test.ts > GET /api/events/search > requires login 71ms
 ✓ tests/auth.test.ts > POST /api/auth/register > creates a regular user and returns a token 159ms
 ✓ tests/auth.test.ts > POST /api/auth/register > stores the password only as a hash 33ms
 ✓ tests/auth.test.ts > POST /api/auth/register > ignores an attempt to register as an admin 25ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an email that is already registered, whatever its case 33ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid name: {"name":"   "} 66ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid email: {"email":"not-an-email"} 16ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {"password":"short"} 24ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {"password":"éééééééééééééééééééééééééééééééééééééééé"} 21ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {} 28ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a request without a body 25ms
 ✓ tests/auth.test.ts > POST /api/auth/login > returns a token for the right credentials 30ms
 ✓ tests/auth.test.ts > POST /api/auth/login > gives the same answer for a wrong password and an unknown email 35ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > creates an admin who can log in 176ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > promotes an existing user without touching their password 64ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > applies the same validation as registration 39ms
 ✓ tests/admin.test.ts > seedDemoData > creates demo accounts and upcoming events in every category 83ms
 ✓ tests/admin.test.ts > seedDemoData > can run again without duplicating anything 62ms
 ✓ tests/app.test.ts > application shell > reports healthy when the database answers 211ms
 ✓ tests/app.test.ts > application shell > answers unknown routes with a JSON 404 22ms
 ✓ tests/app.test.ts > application shell > answers malformed JSON with a 400 50ms
 ✓ tests/app.test.ts > application shell > does not re-run migrations that were already applied 19ms
 ✓ tests/app.test.ts > loadConfig > applies defaults and splits the CORS origins 20ms
 ✓ tests/app.test.ts > loadConfig > refuses to start with a short JWT secret 14ms
 ✓ tests/errorHandler.test.ts > errorHandler > hides the details of unexpected errors but logs them 56ms
 ✓ tests/errorHandler.test.ts > errorHandler > reports an oversized body as the client error it is 11ms

 Test Files  7 passed (7)
      Tests  108 passed (108)
   Start at  00:07:18
   Duration  20.02s (transform 392ms, setup 0ms, collect 7.04s, tests 8.26s, environment 2ms, prepare 1.77s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.31 |    98.18 |   98.61 |   97.31 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
  config.ts        |     100 |      100 |     100 |     100 |                   
 src/auth          |   98.69 |    95.55 |     100 |   98.69 |                   
  ...middleware.ts |     100 |     92.3 |     100 |     100 | 31                
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  auth.schemas.ts  |     100 |      100 |     100 |     100 |                   
  auth.service.ts  |   96.15 |    94.11 |     100 |   96.15 | 30-31             
  createAdmin.ts   |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
 src/bookings      |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
  ...ing.routes.ts |     100 |      100 |     100 |     100 |                   
  ...ng.schemas.ts |     100 |      100 |     100 |     100 |                   
  ...ng.service.ts |     100 |      100 |     100 |     100 |                   
 src/db            |   81.44 |    90.47 |   83.33 |   81.44 |                   
  database.ts      |     100 |    88.88 |     100 |     100 | 28                
  migrate.ts       |      50 |    83.33 |      50 |      50 | 21-23,29-43       
  seed.ts          |     100 |      100 |     100 |     100 |                   
 src/events        |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
  event.routes.ts  |     100 |      100 |     100 |     100 |                   
  event.schemas.ts |     100 |      100 |     100 |     100 |                   
  event.service.ts |     100 |      100 |     100 |     100 |                   
  ...ch.schemas.ts |     100 |      100 |     100 |     100 |                   
 src/shared        |     100 |      100 |     100 |     100 |                   
  errorHandler.ts  |     100 |      100 |     100 |     100 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  validation.ts    |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

## Frontend

```text
RUN  v3.2.7
      Coverage enabled with v8

stderr | tests/events.test.tsx > events page > shows each event with its details
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

stderr | tests/admin.test.tsx > admin page > is hidden from regular users, who land on the events
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/events.test.tsx > events page > shows each event with its details 280ms
 ✓ tests/admin.test.tsx > admin page > is hidden from regular users, who land on the events 354ms
 ✓ tests/events.test.tsx > events page > disables booking for sold-out and started events 147ms
 ✓ tests/events.test.tsx > events page > says so when there are no events, and offers a retry after a failure 161ms
 ✓ tests/auth.test.tsx > authentication > sends a visitor to login and then back to the page they wanted 906ms
 ✓ tests/auth.test.tsx > authentication > shows why a login failed 535ms
 ✓ tests/admin.test.tsx > admin page > adds an event 1338ms
 ✓ tests/events.test.tsx > events page > searches as filters change, and clears them 1173ms
stderr | tests/auth.test.tsx > authentication > registers and opens the events page
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/events.test.tsx > booking tickets > books the chosen number of tickets and refreshes the seats 445ms
 ✓ tests/admin.test.tsx > admin page > edits details without sending seats, so recent bookings are not overwritten 549ms
 ✓ tests/auth.test.tsx > authentication > registers and opens the events page 950ms
 ✓ tests/admin.test.tsx > admin page > shows a duplicate code error inside the form 286ms
 ✓ tests/admin.test.tsx > admin page > adds seats 303ms
 ✓ tests/events.test.tsx > booking tickets > does not submit zero, fractions or more tickets than seats 667ms
 ✓ tests/admin.test.tsx > admin page > deletes after a confirmation 235ms
 ✓ tests/events.test.tsx > booking tickets > keeps the dialog open and explains when the server refuses 219ms
 ✓ tests/auth.test.tsx > authentication > puts a server validation message on the field it belongs to 841ms
 ✓ tests/auth.test.tsx > authentication > logs out 128ms
 ✓ tests/auth.test.tsx > authentication > returns to login when the session has expired 48ms
 ✓ tests/auth.test.tsx > authentication > ignores a damaged saved session 23ms
 ✓ tests/client.test.ts > API client > sends the token and a JSON body 12ms
 ✓ tests/client.test.ts > API client > turns an error answer into an ApiError with its message and fields 2ms
 ✓ tests/client.test.ts > API client > explains when the server cannot be reached or answers with something else 4ms
 ✓ tests/client.test.ts > API client > ends the session on a 401, but not when a login attempt fails 2ms
 ✓ tests/client.test.ts > API client > lists without filters, and searches with only the filters in use 5ms
 ✓ tests/client.test.ts > API client > copes with an empty 204 answer 1ms
 ✓ tests/lib.test.ts > bookingState > is open for an upcoming event with seats 2ms
 ✓ tests/lib.test.ts > bookingState > is soldOut without seats 0ms
 ✓ tests/lib.test.ts > bookingState > is started from the exact start time, even when sold out 0ms
 ✓ tests/lib.test.ts > canCancel > allows only confirmed bookings of events that have not started 0ms
 ✓ tests/lib.test.ts > formatting > shows rupees, with paise only when there are any 1ms
 ✓ tests/lib.test.ts > formatting > round-trips between an ISO instant and a datetime-local value 0ms
 ✓ tests/bookings.test.tsx > my bookings page > lists bookings, with a cancel button only where cancelling is possible 268ms
 ✓ tests/bookings.test.tsx > my bookings page > cancels after a confirmation 251ms
 ✓ tests/bookings.test.tsx > my bookings page > can back out of cancelling, and explains a refusal 368ms
 ✓ tests/bookings.test.tsx > my bookings page > points to the events when there are no bookings 60ms

 Test Files  6 passed (6)
      Tests  36 passed (36)
   Start at  00:07:42
   Duration  12.50s (transform 479ms, setup 3.40s, collect 3.11s, tests 10.58s, environment 11.69s, prepare 1.58s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   99.73 |    98.31 |   98.14 |   99.73 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
 src/api           |     100 |      100 |     100 |     100 |                   
  client.ts        |     100 |      100 |     100 |     100 |                   
 src/auth          |     100 |    94.73 |     100 |     100 |                   
  guards.tsx       |     100 |      100 |     100 |     100 |                   
  session.tsx      |     100 |     92.3 |     100 |     100 | 42                
 src/components    |   99.47 |    98.31 |   94.28 |   99.47 |                   
  ...atsDialog.tsx |     100 |       80 |     100 |     100 | 46                
  Alert.tsx        |     100 |      100 |     100 |     100 |                   
  AuthForm.tsx     |     100 |      100 |     100 |     100 |                   
  BookDialog.tsx   |     100 |    94.44 |   83.33 |     100 | 30                
  Button.tsx       |     100 |      100 |     100 |     100 |                   
  ...irmDialog.tsx |     100 |      100 |     100 |     100 |                   
  Dialog.tsx       |    87.5 |      100 |      50 |    87.5 | 26-28             
  EventAgenda.tsx  |     100 |      100 |     100 |     100 |                   
  ...ormDialog.tsx |     100 |      100 |     100 |     100 |                   
  Field.tsx        |     100 |      100 |     100 |     100 |                   
  FilterBar.tsx    |     100 |      100 |     100 |     100 |                   
  Layout.tsx       |     100 |      100 |     100 |     100 |                   
  LoadState.tsx    |     100 |      100 |     100 |     100 |                   
  Logo.tsx         |     100 |      100 |     100 |     100 |                   
  TicketCard.tsx   |     100 |      100 |     100 |     100 |                   
  Toast.tsx        |     100 |      100 |     100 |     100 |                   
 src/lib           |     100 |       96 |     100 |     100 |                   
  availability.ts  |     100 |      100 |     100 |     100 |                   
  format.ts        |     100 |      100 |     100 |     100 |                   
  hooks.ts         |     100 |    92.59 |     100 |     100 | 37,65             
 src/pages         |     100 |      100 |     100 |     100 |                   
  AdminPage.tsx    |     100 |      100 |     100 |     100 |                   
  BookingsPage.tsx |     100 |      100 |     100 |     100 |                   
  EventsPage.tsx   |     100 |      100 |     100 |     100 |                   
  LoginPage.tsx    |     100 |      100 |     100 |     100 |                   
  RegisterPage.tsx |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```
