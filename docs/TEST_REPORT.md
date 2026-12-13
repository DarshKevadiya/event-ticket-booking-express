# Test report

Unedited output of `npx vitest run --coverage --reporter=verbose` on 13 December 2026
(Windows 10, Node.js 26, PostgreSQL 17). Only the local folder path was removed.

| Suite | Tests | Passed | Statement coverage |
|---|---|---|---|
| Backend | 143 | 143 | 97.99% |
| Frontend | 55 | 55 | 99.42% |

Backend tests send real HTTP requests to the app and use a real PostgreSQL database.
Frontend tests drive the whole app through its UI with a fake server behind `fetch`.

## Backend

```text
RUN  v3.2.7
      Coverage enabled with v8

 ✓ tests/bookings.test.ts > POST /api/events/:id/book > stores a confirmed booking with every required attribute 284ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > gives every booking its own ticket code and payment ID 61ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > gives a free booking a ticket code but no payment ID 59ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking exactly the seats that are left 63ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = 0 and leaves the seats alone 55ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = -1 and leaves the seats alone 62ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = 1.5 and leaves the seats alone 53ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = "2" and leaves the seats alone 55ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = true and leaves the seats alone 51ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = null and leaves the seats alone 54ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects tickets = undefined and leaves the seats alone 51ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > rejects more tickets than seats and leaves the seats alone 59ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > says when an event is sold out 56ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > allows booking until the event starts, and not from that moment on 61ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > answers 404 for an unknown or deleted event 60ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > requires login 45ms
 ✓ tests/bookings.test.ts > POST /api/events/:id/book > never oversells when many people book at the same moment 162ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > lists only my bookings, newest first 74ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > shows the same ticket code and payment ID as when booking, even after cancelling 70ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > keeps the price paid when the event price changes later 62ms
 ✓ tests/bookings.test.ts > GET /api/bookings/me > requires login 44ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > marks the booking as cancelled and returns its seats 65ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > cannot be done twice 66ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > returns the seats once when cancelled twice at the same moment 72ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused to anyone else, even an admin 69ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > is refused once the event has started 55ms
 ✓ tests/bookings.test.ts > POST /api/bookings/:id/cancel > answers 404 for an unknown booking 59ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > is refused while someone holds tickets 64ms
 ✓ tests/bookings.test.ts > deleting an event that has bookings > is allowed once they are cancelled, and the history keeps the event 75ms
 ✓ tests/events.test.ts > authentication > rejects a missing, malformed or forged token 208ms
 ✓ tests/events.test.ts > authentication > rejects an expired token 49ms
 ✓ tests/events.test.ts > authentication > rejects the token of a user who no longer exists 54ms
 ✓ tests/events.test.ts > authentication > keeps regular users out of every admin endpoint 79ms
 ✓ tests/events.test.ts > POST /api/events > creates an event with every required attribute 50ms
 ✓ tests/events.test.ts > POST /api/events > rejects an event code that exists, ignoring case and spaces 58ms
 ✓ tests/events.test.ts > POST /api/events > rejects code = "has spaces" 77ms
 ✓ tests/events.test.ts > POST /api/events > rejects name = "" 41ms
 ✓ tests/events.test.ts > POST /api/events > rejects venue = undefined 43ms
 ✓ tests/events.test.ts > POST /api/events > rejects category = "wedding" 41ms
 ✓ tests/events.test.ts > POST /api/events > rejects startsAt = "tomorrow" 44ms
 ✓ tests/events.test.ts > POST /api/events > rejects startsAt = "2030-06-01T11:59:59.000Z" 41ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = -1 44ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = 10.999 44ms
 ✓ tests/events.test.ts > POST /api/events > rejects price = "10" 42ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = 1.5 43ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = -1 41ms
 ✓ tests/events.test.ts > POST /api/events > rejects seatsAvailable = 1000001 46ms
 ✓ tests/events.test.ts > GET /api/events > lists upcoming events, soonest first 56ms
 ✓ tests/events.test.ts > GET /api/events > drops an event at the moment it starts 48ms
 ✓ tests/events.test.ts > PUT /api/events/:id > updates the supplied details and keeps the rest 60ms
 ✓ tests/events.test.ts > PUT /api/events/:id > lets an event keep its own code 51ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects a code used by another event 60ms
 ✓ tests/events.test.ts > PUT /api/events/:id > rejects invalid details, a past date and an empty update 59ms
 ✓ tests/events.test.ts > PUT /api/events/:id > answers 404 for id 00000000-0000-4000-8000-000000000000 46ms
 ✓ tests/events.test.ts > PUT /api/events/:id > answers 404 for id not-a-uuid 41ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > removes the event and frees its code 60ms
 ✓ tests/events.test.ts > DELETE /api/events/:id > answers 404 for an unknown or already deleted event 58ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > adds to the seats available 49ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = 0 48ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = -5 47ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = 2.5 47ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = "50" 48ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects seats = undefined 47ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > rejects a total above the seat limit 50ms
 ✓ tests/events.test.ts > POST /api/events/:id/add-seats > answers 404 for an unknown event 43ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by no filters 292ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by part of the name, any case 63ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by part of the venue 58ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by category 63ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by earliest date 67ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by latest date, including that whole day 64ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by exact instants 59ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by inclusive price range 56ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by several filters together 63ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by blank filters, as sent by an empty form 54ms
 ✓ tests/search.test.ts > GET /api/events/search > filters by no match 54ms
 ✓ tests/search.test.ts > GET /api/events/search > treats % and _ as ordinary characters 60ms
 ✓ tests/search.test.ts > GET /api/events/search > never returns events that have started 57ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad category: {"category":"wedding"} 56ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateFrom: {"dateFrom":"soon"} 56ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateFrom: {"dateFrom":"2030-02-31"} 55ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad minPrice: {"minPrice":"cheap"} 60ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad maxPrice: {"maxPrice":"-1"} 62ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad dateTo: {"dateFrom":"2030-07-10","dateTo":"2030-07-01"} 56ms
 ✓ tests/search.test.ts > GET /api/events/search > rejects a bad maxPrice: {"minPrice":"500","maxPrice":"100"} 56ms
 ✓ tests/search.test.ts > GET /api/events/search > requires login 53ms
 ✓ tests/adminBookings.test.ts > keeps regular users out of the admin booking endpoints 235ms
 ✓ tests/adminBookings.test.ts > refunds > are recorded when a user cancels a paid booking 69ms
 ✓ tests/adminBookings.test.ts > refunds > are not recorded for a free booking 73ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/events/:id/bookings > shows who booked, how many tickets and the references 73ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/events/:id/bookings > answers 404 for an unknown event 52ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/bookings > lists the confirmed bookings of every event with their customers, newest first 105ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/bookings > lists cancelled bookings with their refunds, last cancelled first 77ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/bookings > requires a known status 52ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/bookings/by-code/:ticketCode > finds a booking, ignoring case and surrounding spaces 55ms
 ✓ tests/adminBookings.test.ts > GET /api/admin/bookings/by-code/:ticketCode > answers 404 for an unknown code 50ms
 ✓ tests/adminBookings.test.ts > POST /api/admin/bookings/:id/cancel > cancels anyone's booking, refunds it and returns the seats 64ms
 ✓ tests/adminBookings.test.ts > POST /api/admin/bookings/:id/cancel > follows the same rules as a user cancelling 79ms
 ✓ tests/adminBookings.test.ts > POST /api/events/:id/cancel > cancels and refunds every confirmed booking 101ms
 ✓ tests/adminBookings.test.ts > POST /api/events/:id/cancel > hides the event from users and stops further changes to it 73ms
 ✓ tests/adminBookings.test.ts > POST /api/events/:id/cancel > is refused once the event has started, and for an unknown event 51ms
 ✓ tests/adminBookings.test.ts > POST /api/events/:id/cancel > copes with bookings and cancellations arriving at the same moment 136ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/events > adds sales to each upcoming event, counting confirmed bookings only 312ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/events > keeps showing cancelled events, marked as cancelled 70ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/events > lists past events separately, most recent first 72ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/events > can be filtered like the public search 63ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/events > rejects an unknown period and invalid filters 58ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/summary > is all zeros before anything exists 69ms
 ✓ tests/adminEvents.test.ts > GET /api/admin/summary > adds up sales, refunds and the seats that can still be booked 97ms
 ✓ tests/adminEvents.test.ts > keeps regular users out 66ms
 ✓ tests/auth.test.ts > POST /api/auth/register > creates a regular user and returns a token 128ms
 ✓ tests/auth.test.ts > POST /api/auth/register > stores the password only as a hash 33ms
 ✓ tests/auth.test.ts > POST /api/auth/register > ignores an attempt to register as an admin 20ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an email that is already registered, whatever its case 28ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid name: {"name":"   "} 50ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid email: {"email":"not-an-email"} 18ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {"password":"short"} 15ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {"password":"éééééééééééééééééééééééééééééééééééééééé"} 16ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects an invalid password: {} 16ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a request without a body 15ms
 ✓ tests/auth.test.ts > POST /api/auth/login > returns a token for the right credentials 26ms
 ✓ tests/auth.test.ts > POST /api/auth/login > gives the same answer for a wrong password and an unknown email 31ms
 ✓ tests/adminTeam.test.ts > managing admins > lists admins only, without their passwords 250ms
 ✓ tests/adminTeam.test.ts > managing admins > gives a registered user admin access straight away 44ms
 ✓ tests/adminTeam.test.ts > managing admins > explains why someone cannot be added 51ms
 ✓ tests/adminTeam.test.ts > managing admins > removes admin access straight away and keeps the account 58ms
 ✓ tests/adminTeam.test.ts > managing admins > does not let admins remove themselves 35ms
 ✓ tests/adminTeam.test.ts > managing admins > always leaves an admin when two remove each other at the same moment 211ms
 ✓ tests/adminTeam.test.ts > managing admins > answers 404 for someone who is not an admin 38ms
 ✓ tests/adminTeam.test.ts > managing admins > keeps regular users out 32ms
 ✓ tests/errorHandler.test.ts > errorHandler > hides the details of unexpected errors but logs them 43ms
 ✓ tests/errorHandler.test.ts > errorHandler > reports an oversized body as the client error it is 5ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > creates an admin who can log in 143ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > promotes an existing user without touching their password 44ms
 ✓ tests/admin.test.ts > createOrPromoteAdmin > applies the same validation as registration 27ms
 ✓ tests/admin.test.ts > seedDemoData > creates demo accounts and upcoming events in every category 61ms
 ✓ tests/admin.test.ts > seedDemoData > can run again without duplicating anything 44ms
 ✓ tests/app.test.ts > application shell > reports healthy when the database answers 102ms
 ✓ tests/app.test.ts > application shell > answers unknown routes with a JSON 404 18ms
 ✓ tests/app.test.ts > application shell > answers malformed JSON with a 400 28ms
 ✓ tests/app.test.ts > application shell > does not re-run migrations that were already applied 16ms
 ✓ tests/app.test.ts > loadConfig > applies defaults and splits the CORS origins 16ms
 ✓ tests/app.test.ts > loadConfig > refuses to start with a short JWT secret 14ms

 Test Files  10 passed (10)
      Tests  143 passed (143)
   Start at  15:38:46
   Duration  17.97s (transform 305ms, setup 0ms, collect 4.60s, tests 9.35s, environment 3ms, prepare 1.23s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.99 |    97.99 |      99 |   97.99 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
  config.ts        |     100 |      100 |     100 |     100 |                   
 src/admin         |     100 |    97.14 |     100 |     100 |                   
  admin.routes.ts  |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
  team.service.ts  |     100 |    94.11 |     100 |     100 | 38                
 src/auth          |   98.78 |    95.74 |     100 |   98.78 |                   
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
 src/events        |     100 |    98.98 |     100 |     100 |                   
  ...repository.ts |     100 |    96.96 |     100 |     100 | 143               
  event.routes.ts  |     100 |      100 |     100 |     100 |                   
  event.rules.ts   |     100 |      100 |     100 |     100 |                   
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

 ✓ tests/admin.test.tsx > admin page > is hidden from regular users, who land on the events 272ms
 ✓ tests/events.test.tsx > events page > shows each event with its details 267ms
 ✓ tests/events.test.tsx > events page > disables booking for sold-out and started events 122ms
 ✓ tests/events.test.tsx > events page > says so when there are no events, and offers a retry after a failure 144ms
 ✓ tests/auth.test.tsx > authentication > sends a visitor to login and then back to the page they wanted 840ms
 ✓ tests/auth.test.tsx > authentication > shows why a login failed 517ms
 ✓ tests/admin.test.tsx > admin page > adds an event 1134ms
 ✓ tests/events.test.tsx > events page > searches as filters change, and clears them 966ms
 ✓ tests/admin.test.tsx > admin page > edits details without sending seats, so recent bookings are not overwritten 503ms
 ✓ tests/events.test.tsx > booking tickets > books the chosen number of tickets and refreshes the seats 423ms
stderr | tests/auth.test.tsx > authentication > registers and opens the events page
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/admin.test.tsx > admin page > shows a duplicate code error inside the form 228ms
 ✓ tests/auth.test.tsx > authentication > registers and opens the events page 894ms
 ✓ tests/admin.test.tsx > admin page > adds seats 316ms
 ✓ tests/events.test.tsx > booking tickets > does not submit zero, fractions or more tickets than seats 584ms
 ✓ tests/admin.test.tsx > admin page > deletes after a confirmation 182ms
 ✓ tests/events.test.tsx > booking tickets > keeps the dialog open and explains when the server refuses 188ms
 ✓ tests/admin.test.tsx > admin page > sums up sales, overall and for each event 133ms
 ✓ tests/auth.test.tsx > authentication > puts a server validation message on the field it belongs to 710ms
 ✓ tests/auth.test.tsx > authentication > logs out 98ms
 ✓ tests/auth.test.tsx > authentication > returns to login when the session has expired 57ms
 ✓ tests/auth.test.tsx > authentication > ignores a damaged saved session 18ms
 ✓ tests/admin.test.tsx > admin page > filters the events and switches to past ones, which cannot be changed 481ms
 ✓ tests/admin.test.tsx > admin page > cancels an event after a confirmation and reports the refunds 251ms
 ✓ tests/adminBookings.test.tsx > bookings of an event > shows who booked, and refunds a booking that is cancelled 485ms
 ✓ tests/adminBookings.test.tsx > bookings of an event > says when nobody has booked, and when the event does not exist 75ms
stderr | tests/adminReports.test.tsx > the figures on the admin page > "Tickets sold" opens every confirmed booking with its customer
The tag <search> is unrecognized in this browser. If you meant to render a React component, start its name with an uppercase letter.

 ✓ tests/adminBookings.test.tsx > finding a booking by ticket code > shows the booking with its event 399ms
 ✓ tests/adminReports.test.tsx > the figures on the admin page > "Tickets sold" opens every confirmed booking with its customer 491ms
 ✓ tests/bookings.test.tsx > my bookings page > lists bookings, with a cancel button only where cancelling is possible 244ms
 ✓ tests/bookings.test.tsx > my bookings page > shows the ticket code and payment ID of each booking 52ms
 ✓ tests/adminReports.test.tsx > the figures on the admin page > "Revenue" opens the paid bookings only 168ms
 ✓ tests/bookings.test.tsx > my bookings page > shows the refund of a cancelled booking, and who cancelled it 35ms
 ✓ tests/adminReports.test.tsx > the figures on the admin page > "Refunded" opens the cancelled tickets with customer and refund 124ms
 ✓ tests/adminBookings.test.tsx > finding a booking by ticket code > does not offer to cancel once the event has started 388ms
 ✓ tests/bookings.test.tsx > my bookings page > opens a ticket with its QR code and every detail 168ms
 ✓ tests/adminReports.test.tsx > the figures on the admin page > "Seats left" opens the events that can still be booked 182ms
 ✓ tests/bookings.test.tsx > my bookings page > has no QR code on a cancelled ticket, only its refund 118ms
 ✓ tests/bookings.test.tsx > my bookings page > cancels after a confirmation 168ms
 ✓ tests/bookings.test.tsx > my bookings page > can back out of cancelling, and explains a refusal 274ms
 ✓ tests/bookings.test.tsx > my bookings page > points to the events when there are no bookings 24ms
 ✓ tests/adminBookings.test.tsx > finding a booking by ticket code > clears the last result and explains when a code is unknown 668ms
 ✓ tests/adminReports.test.tsx > finds bookings by customer, event or any reference 604ms
 ✓ tests/lib.test.ts > bookingState > is open for an upcoming event with seats 2ms
 ✓ tests/lib.test.ts > bookingState > is soldOut without seats 0ms
 ✓ tests/lib.test.ts > bookingState > is started from the exact start time, even when sold out 0ms
 ✓ tests/lib.test.ts > canCancel > allows only confirmed bookings of events that have not started 0ms
 ✓ tests/lib.test.ts > formatting > shows rupees, with paise only when there are any 1ms
 ✓ tests/lib.test.ts > formatting > round-trips between an ISO instant and a datetime-local value 1ms
 ✓ tests/client.test.ts > API client > sends the token and a JSON body 10ms
 ✓ tests/client.test.ts > API client > turns an error answer into an ApiError with its message and fields 3ms
 ✓ tests/client.test.ts > API client > explains when the server cannot be reached or answers with something else 4ms
 ✓ tests/client.test.ts > API client > ends the session on a 401, but not when a login attempt fails 1ms
 ✓ tests/client.test.ts > API client > lists without filters, and searches with only the filters in use 4ms
 ✓ tests/client.test.ts > API client > copes with an empty 204 answer 1ms
 ✓ tests/adminTeam.test.tsx > admins page > adds and removes admins, but never yourself 691ms
 ✓ tests/adminTeam.test.tsx > admins page > explains why someone cannot be added 313ms

 Test Files  9 passed (9)
      Tests  55 passed (55)
   Start at  15:39:06
   Duration  13.46s (transform 557ms, setup 2.96s, collect 4.24s, tests 15.05s, environment 9.42s, prepare 1.62s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   99.42 |    97.64 |    96.2 |   99.42 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
 src/api           |     100 |      100 |     100 |     100 |                   
  client.ts        |     100 |      100 |     100 |     100 |                   
 src/auth          |     100 |    94.73 |     100 |     100 |                   
  guards.tsx       |     100 |      100 |     100 |     100 |                   
  session.tsx      |     100 |     92.3 |     100 |     100 | 42                
 src/components    |    99.6 |    98.75 |   93.61 |    99.6 |                   
  ...atsDialog.tsx |     100 |       80 |     100 |     100 | 46                
  ...okingCard.tsx |     100 |      100 |      75 |     100 |                   
  AdminLayout.tsx  |     100 |      100 |     100 |     100 |                   
  Alert.tsx        |     100 |      100 |     100 |     100 |                   
  AuthForm.tsx     |     100 |      100 |     100 |     100 |                   
  BookDialog.tsx   |     100 |    94.44 |   83.33 |     100 | 32                
  ...ngDetails.tsx |     100 |      100 |     100 |     100 |                   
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
  SummaryStrip.tsx |     100 |      100 |     100 |     100 |                   
  TicketCard.tsx   |     100 |      100 |     100 |     100 |                   
  TicketDialog.tsx |     100 |      100 |     100 |     100 |                   
  Toast.tsx        |     100 |      100 |     100 |     100 |                   
 src/lib           |     100 |    96.07 |     100 |     100 |                   
  availability.ts  |     100 |      100 |     100 |     100 |                   
  format.ts        |     100 |      100 |     100 |     100 |                   
  hooks.ts         |     100 |    92.59 |     100 |     100 | 37,65             
 src/pages         |   98.96 |    96.42 |   94.82 |   98.96 |                   
  AdminPage.tsx    |   98.73 |    94.87 |    92.3 |   98.73 | 142,144           
  BookingsPage.tsx |     100 |      100 |     100 |     100 |                   
  ...kingsPage.tsx |     100 |     87.5 |     100 |     100 | 28                
  EventsPage.tsx   |     100 |      100 |     100 |     100 |                   
  ...icketPage.tsx |     100 |      100 |     100 |     100 |                   
  LoginPage.tsx    |     100 |      100 |     100 |     100 |                   
  RegisterPage.tsx |     100 |      100 |     100 |     100 |                   
  SalesPage.tsx    |    94.8 |    93.75 |   85.71 |    94.8 | 47-49,59          
  SeatsPage.tsx    |   97.22 |    88.88 |     100 |   97.22 | 30                
  TeamPage.tsx     |     100 |      100 |   85.71 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```
