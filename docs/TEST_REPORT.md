# Test report

Unedited output of `npx vitest run --coverage --reporter=verbose` on 13 December 2026
(Windows 10, Node.js 26, PostgreSQL 17). Only the local folder path was removed.

| Suite | Tests | Passed | Statement coverage |
|---|---|---|---|
| Backend | 111 | 111 | 97.31% |
| Frontend | 37 | 37 | 99.73% |

Backend tests send real HTTP requests to the app and use a real PostgreSQL database.
Frontend tests drive the whole app through its UI with a fake server behind `fetch`.

## Backend

```text
RUN  v3.2.7
      Coverage enabled with v8

 ✓ tests/bookings.test.ts > POST /api/events/:id/book > stores a confirmed booking with every required attribute 226ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > gives every booking its own ticket code and payment ID 80ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > gives a free booking a ticket code but no payment ID 80ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking exactly the seats that are left 76ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = 0 and leaves the seats alone 63ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = -1 and leaves the seats alone 59ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = 1.5 and leaves the seats alone 90ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = "2" and leaves the seats alone 61ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = true and leaves the seats alone 65ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = null and leaves the seats alone 73ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = undefined and leaves the seats alone 64ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects more tickets than seats and leaves the seats alone 89ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > says when an event is sold out 100ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking until the event starts, and not from that moment on 68ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > answers 404 for an unknown or deleted event 103ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > requires login 63ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > never oversells when many people book at the same moment 199ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > lists only my bookings, newest first 85ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > shows the same ticket code and payment ID as when booking, even after cancelling 101ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > keeps the price paid when the event price changes later 73ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > requires login 60ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > marks the booking as cancelled and returns its seats 72ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > cannot be done twice 85ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > returns the seats once when cancelled twice at the same moment 80ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused to anyone else, even an admin 105ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused once the event has started 77ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > answers 404 for an unknown booking 70ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > is refused while someone holds tickets 66ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > is allowed once they are cancelled, and the history keeps the event 72ms
 ✓ tests/events.test.ts > authentication > rejects a missing, malformed or forged token 300ms
 ✓ tests/events.test.ts > authentication > rejects an expired token 48ms
 ✓ tests/events.test.ts > authentication > rejects the token of a user who no longer exists 50ms
 ✓ tests/events.test.ts > authentication > keeps regular users out of every admin endpoint 73ms
 ✓ tests/events.test.ts > POST /api/events > creates an event with every required attribute 52ms
 ✓ tests/events.test.ts > POST /api/events > rejects an event code that exists, ignoring case and spaces 53ms
 ✓ tests/events.test.ts > POST /api/events > rejects code = "has spaces" 80ms
 ✓ tests/events.test.ts > POST /api/events > rejects name = "" 50ms
 ✓ tests/events.test.ts > POST /api/events > rejects venue = undefined 47ms
 ✓ tests/events.test.ts > POST /api/events > rejects category = "wedding" 56ms
 ✓ tests/events.test.ts > POST /api/events > rejects startsAt = "tomorrow" 53ms
 ✓ tests/events.test.ts > POST /api/events > rejects startsAt = "2030-06-01T11:59:59.000Z" 42ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = -1 55ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = 10.999 56ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = "10" 45ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = 1.5 40ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = -1 47ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = 1000001 41ms
 ✓ tests/events.test.ts > GET /api/events > lists upcoming events, soonest first 53ms
 ✓ tests/events.test.ts > GET /api/events > drops an event at the moment it starts 47ms
 ✓ tests/events.test.ts > PUT /api/events/:id > updates the supplied details and keeps the rest 52ms
 ✓ tests/events.test.ts > PUT /api/events/:id > lets an event keep its own code 46ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects a code used by another event 59ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects invalid details, a past date and an empty update 229ms
 ✓ tests/events.test.ts > PUT /api/events/:id > answers 404 for id 00000000-0000-4000-8000-000000000000 43ms
 ✓ tests/events.test.ts > PUT /api/events/:id > answers 404 for id not-a-uuid 46ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > removes the event and frees its code 62ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > answers 404 for an unknown or already deleted event 66ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > adds to the seats available 58ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = 0 55ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = -5 53ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = 2.5 59ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = "50" 47ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = undefined 45ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects a total above the seat limit 48ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > answers 404 for an unknown event 47ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by no filters 189ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by part of the name, any case 77ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by part of the venue 84ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by category 83ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by earliest date 73ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by latest date, including that whole day 63ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by exact instants 70ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by inclusive price range 60ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by several filters together 63ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by blank filters, as sent by an empty form 56ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by no match 62ms
 ✓ tests/search.test.ts > GET /api/events/search > treats % and _ as ordinary characters 71ms
 ✓ tests/search.test.ts > GET /api/events/search > never returns events that have started 54ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad category: {"category":"wedding"} 56ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateFrom: {"dateFrom":"soon"} 54ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateFrom: {"dateFrom":"2030-02-31"} 53ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad minPrice: {"minPrice":"cheap"} 53ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad maxPrice: {"maxPrice":"-1"} 52ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateTo: {"dateFrom":"2030-07-10","dateTo":"2030-07-01"} 59ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad maxPrice: {"minPrice":"500","maxPrice":"100"} 53ms
 ✓ tests/search.test.ts > GET /api/events/search > requires login 51ms
 ✓ tests/auth.test.ts > POST /api/auth/register > creates a regular user and returns a token 130ms
 ✓ tests/auth.test.ts > POST /api/auth/register > stores the password only as a hash 24ms
 ✓ tests/auth.test.ts > POST /api/auth/register > ignores an attempt to register as an admin 25ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an email that is already registered, whatever its case 38ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid name: {"name":"   "} 60ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid email: {"email":"not-an-email"} 15ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {"password":"short"} 18ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {"password":"éééééééééééééééééééééééééééééééééééééééé"} 18ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {} 16ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a request without a body 16ms
 ✓ tests/auth.test.ts > POST /api/auth/login > returns a token for the right credentials 29ms
 ✓ tests/auth.test.ts > POST /api/auth/login > gives the same answer for a wrong password and an unknown email 27ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > creates an admin who can log in 151ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > promotes an existing user without touching their password 53ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > applies the same validation as registration 32ms
 ✓ tests/admin.test.ts > seedDemoData > creates demo accounts and upcoming events in every category 71ms
 ✓ tests/admin.test.ts > seedDemoData > can run again without duplicating anything 46ms
 ✓ tests/app.test.ts > application shell > reports healthy when the database answers 230ms
 ✓ tests/app.test.ts > application shell > answers unknown routes with a JSON 404 16ms
 ✓ tests/app.test.ts > application shell > answers malformed JSON with a 400 36ms
 ✓ tests/app.test.ts > application shell > does not re-run migrations that were already applied 16ms
 ✓ tests/app.test.ts > loadConfig > applies defaults and splits the CORS origins 15ms
 ✓ tests/app.test.ts > loadConfig > refuses to start with a short JWT secret 14ms
 ✓ tests/errorHandler.test.ts > errorHandler > hides the details of unexpected errors but logs them 53ms
 ✓ tests/errorHandler.test.ts > errorHandler > reports an oversized body as the client error it is 6ms

 Test Files  7 passed (7)
      Tests  111 passed (111)
   Start at  14:55:35
   Duration  14.86s (transform 371ms, setup 0ms, collect 3.78s, tests 7.42s, environment 2ms, prepare 1.01s)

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

 ✓ tests/events.test.tsx > events page > shows each event with its details 391ms
 ✓ tests/admin.test.tsx > admin page > is hidden from regular users, who land on the events 465ms
 ✓ tests/events.test.tsx > events page > disables booking for sold-out and started events 207ms
 ✓ tests/events.test.tsx > events page > says so when there are no events, and offers a retry after a failure 195ms
 ✓ tests/auth.test.tsx > authentication > sends a visitor to login and then back to the page they wanted 1239ms
 ✓ tests/admin.test.tsx > admin page > adds an event 1345ms
 ✓ tests/auth.test.tsx > authentication > shows why a login failed 572ms
 ✓ tests/events.test.tsx > events page > searches as filters change, and clears them 1193ms
 ✓ tests/admin.test.tsx > admin page > edits details without sending seats, so recent bookings are not overwritten 550ms
 ✓ tests/events.test.tsx > booking tickets > books the chosen number of tickets and refreshes the seats 486ms
stderr | tests/auth.test.tsx > authentication > registers and opens the events page
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/admin.test.tsx > admin page > shows a duplicate code error inside the form 618ms
 ✓ tests/auth.test.tsx > authentication > registers and opens the events page 1255ms
 ✓ tests/events.test.tsx > booking tickets > does not submit zero, fractions or more tickets than seats 820ms
 ✓ tests/admin.test.tsx > admin page > adds seats 293ms
 ✓ tests/admin.test.tsx > admin page > deletes after a confirmation 255ms
 ✓ tests/events.test.tsx > booking tickets > keeps the dialog open and explains when the server refuses 322ms
 ✓ tests/auth.test.tsx > authentication > puts a server validation message on the field it belongs to 1576ms
 ✓ tests/auth.test.tsx > authentication > logs out 224ms
 ✓ tests/auth.test.tsx > authentication > returns to login when the session has expired 177ms
 ✓ tests/auth.test.tsx > authentication > ignores a damaged saved session 64ms
 ✓ tests/client.test.ts > API client > sends the token and a JSON body 11ms
 ✓ tests/client.test.ts > API client > turns an error answer into an ApiError with its message and fields 3ms
 ✓ tests/client.test.ts > API client > explains when the server cannot be reached or answers with something else 4ms
 ✓ tests/client.test.ts > API client > ends the session on a 401, but not when a login attempt fails 2ms
 ✓ tests/client.test.ts > API client > lists without filters, and searches with only the filters in use 5ms
 ✓ tests/client.test.ts > API client > copes with an empty 204 answer 1ms
 ✓ tests/bookings.test.tsx > my bookings page > lists bookings, with a cancel button only where cancelling is possible 425ms
 ✓ tests/bookings.test.tsx > my bookings page > shows the ticket code and payment ID of each booking 152ms
 ✓ tests/bookings.test.tsx > my bookings page > cancels after a confirmation 294ms
 ✓ tests/lib.test.ts > bookingState > is open for an upcoming event with seats 4ms
 ✓ tests/lib.test.ts > bookingState > is soldOut without seats 0ms
 ✓ tests/lib.test.ts > bookingState > is started from the exact start time, even when sold out 1ms
 ✓ tests/lib.test.ts > canCancel > allows only confirmed bookings of events that have not started 0ms
 ✓ tests/lib.test.ts > formatting > shows rupees, with paise only when there are any 1ms
 ✓ tests/lib.test.ts > formatting > round-trips between an ISO instant and a datetime-local value 1ms
 ✓ tests/bookings.test.tsx > my bookings page > can back out of cancelling, and explains a refusal 436ms
 ✓ tests/bookings.test.tsx > my bookings page > points to the events when there are no bookings 56ms

 Test Files  6 passed (6)
      Tests  37 passed (37)
   Start at  14:55:52
   Duration  13.02s (transform 726ms, setup 2.96s, collect 3.52s, tests 13.66s, environment 9.08s, prepare 1.49s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   99.73 |    98.33 |   98.16 |   99.73 |                   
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
  BookDialog.tsx   |     100 |    94.44 |   83.33 |     100 | 32                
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
 src/lib           |     100 |    96.07 |     100 |     100 |                   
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
