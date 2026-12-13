# Foyer: Event Ticket Booking System

A full-stack app for finding upcoming events and booking tickets. Users register, search
events, book tickets and cancel bookings. Admins add, edit, cancel and delete
events, add seats, see who booked, and cancel and refund bookings.

| Part | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express 5, Zod, JWT, bcrypt |
| Database | PostgreSQL, with plain SQL through `pg` |
| Frontend | React 19, TypeScript, Tailwind CSS 4, Vite |
| Tests | Vitest, Supertest, Testing Library |

**Tests:** 143 backend tests (97% statement coverage) and 55 frontend tests (99%), all passing.
See the [test report](docs/TEST_REPORT.md).

![Events page](docs/screenshots/02-events.png)

## Run it locally

You need Node.js 20 or newer and a running PostgreSQL server (developed on version 17).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set:

- `DATABASE_URL` and `TEST_DATABASE_URL`: your PostgreSQL user, password and port.
- `JWT_SECRET`: at least 32 characters. The file shows a command that generates one.

Then create the database, load the demo data and start the API on <http://localhost:4000>:

```bash
npm run db:create
npm run db:seed
npm run dev
```

Migrations run automatically on seeding and on startup.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Requests to `/api` are forwarded to the backend.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@12345` |
| User | `user@example.com` | `User@12345` |

Registration always creates a regular user. Admins can give other users access on the Admins
page. To create the first admin, or promote an existing user, from the command line:

```bash
cd backend
npm run admin:create -- --name "Asha" --email asha@example.com --password "a-long-password"
```

### Run the tests

```bash
cd backend && npm test       # creates and uses the separate TEST_DATABASE_URL database
cd frontend && npm test
```

Use `npm run coverage` in either folder for a coverage report. The backend suite wipes its
database, so it refuses to run unless the database name ends in `_test`.

## Deploy to Vercel

`vercel.json` deploys both parts as one Vercel project: the frontend as static files, and the API
as a function (`api/index.mjs`) on the same domain.

1. Import this repository in Vercel and keep the repository root as the root directory.
2. Set these environment variables:
   - `DATABASE_URL`: a hosted PostgreSQL database. Use its pooled connection string.
   - `JWT_SECRET`: at least 32 random characters, different from your local one.
3. Deploy. The build applies new database migrations to `DATABASE_URL`.
4. Create the first admin with `npm run admin:create`, with `DATABASE_URL` set to the hosted database.

## API

All routes except register and login need an `Authorization: Bearer <token>` header.

| Method and path | Who | What it does |
|---|---|---|
| `POST /api/auth/register` | Anyone | Create an account: `name`, `email`, `password` |
| `POST /api/auth/login` | Anyone | Log in: `email`, `password` |
| `GET /api/events` | User | List upcoming events, soonest first |
| `GET /api/events/search` | User | Filter by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| `POST /api/events` | Admin | Add an event |
| `PUT /api/events/:id` | Admin | Update the details supplied |
| `DELETE /api/events/:id` | Admin | Delete an event |
| `POST /api/events/:id/cancel` | Admin | Cancel an event, and cancel and refund all its bookings |
| `POST /api/events/:id/add-seats` | Admin | Add seats: `{ "seats": 50 }` |
| `POST /api/events/:id/book` | User | Book tickets: `{ "tickets": 2 }` |
| `GET /api/bookings/me` | User | List my bookings, newest first |
| `POST /api/bookings/:id/cancel` | Owner | Cancel a booking |
| `GET /api/admin/summary` | Admin | Tickets sold, revenue, refunds and seats left |
| `GET /api/admin/events` | Admin | List events with sales: `when=upcoming` or `past`, plus the search filters |
| `GET /api/admin/events/:id/bookings` | Admin | See who booked an event |
| `GET /api/admin/bookings` | Admin | List bookings with their customers: `status=confirmed` or `cancelled` |
| `GET /api/admin/bookings/by-code/:ticketCode` | Admin | Find a booking by its ticket code |
| `POST /api/admin/bookings/:id/cancel` | Admin | Cancel and refund anyone's booking |
| `GET /api/admin/admins` | Admin | List admins |
| `POST /api/admin/admins` | Admin | Make a registered user an admin: `email` |
| `DELETE /api/admin/admins/:id` | Admin | Remove someone's admin access |
| `GET /api/health` | Anyone | Check the API and its database |

An event looks like this:

```json
{
  "id": "5b1c…",
  "code": "JAZZ-01",
  "name": "Midnight Jazz Sessions",
  "venue": "The Blue Room, Mumbai",
  "category": "concert",
  "startsAt": "2026-12-15T15:30:00.000Z",
  "price": 799,
  "seatsAvailable": 60
}
```

Every error has the same shape. `fields` appears when specific inputs are invalid:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "fields": { "tickets": "…" } } }
```

## Business rules

| Rule | How it is enforced |
|---|---|
| Unique event code | Unique index in PostgreSQL. Codes are stored in upper case, so `rock-01` equals `ROCK-01`. |
| Valid ticket count | Must be a JSON whole number of at least 1. `"2"`, `1.5` and `true` are rejected. |
| No overselling | The event row is locked from the seat check to the commit, and the database refuses negative seats. |
| No past events | An event cannot be booked from its exact start time onwards. |
| Price at time of booking | The total is stored with the booking and never recalculated. |
| Ticket code and payment ID | Each booking gets a unique random ticket code (`TKT-…`) and payment ID (`PAY-…`), generated by PostgreSQL and shown under My bookings. The ticket's QR code holds the ticket code, for looking it up at the door. |
| Cancellation | Only the owner or an admin, only before the start, only once. The event row is locked, so two simultaneous requests cannot return the seats twice. |
| Refunds | Cancelling a paid booking always records a refund (`RFD-…`) of the full amount against its payment ID. The database refuses a cancelled paid booking without one. |
| Cancelled events | All confirmed bookings are cancelled and refunded in the same transaction. The event can no longer be seen by users, booked or changed. |
| Admin access | Admins cannot remove themselves, so one is always left. |

### Decisions where the brief was open

- **Deleting an event** is refused while anyone holds tickets for it. Otherwise it is hidden
  rather than erased, so cancelled bookings still show which event they were for.
- **Admins can cancel other people's bookings**, which goes beyond the brief. They use a separate
  admin endpoint: `POST /api/bookings/:id/cancel` still accepts only the person who booked.
- **Listing and search return upcoming events only.**
- **New dates must be in the future** when adding or updating an event.
- **No real money moves.** Payment and refund IDs are references generated by this app, not by a
  payment provider. Free bookings have neither.
- **Prices are in Indian rupees.** The currency is only a display setting in the frontend.

## How the code is organised

```
backend/src
  auth/       accounts, login, tokens and access checks
  events/     event management and search
  bookings/   booking, history, cancellation and refunds
  admin/      admin routes, sales summary and admin access
  db/         connection, transactions, SQL migrations, demo data
  shared/     errors and input validation
  cli/        command-line entry points
frontend/src
  api/        typed API client
  auth/       session and page guards
  components/ pages/ lib/
```

In the backend, routes handle HTTP, services hold the business rules, and repositories hold the
SQL. The database pool, configuration and clock are passed in, so tests run against real
PostgreSQL and can set the time to the millisecond an event starts.

## Screenshots

| | |
|---|---|
| **Booking tickets** ![Booking dialog](docs/screenshots/04-book-dialog.png) | **Filtering** ![Search results](docs/screenshots/03-search.png) |
| **My bookings** ![My bookings](docs/screenshots/05-my-bookings.png) | **Managing events** ![Admin page](docs/screenshots/06-admin.png) |
| **Ticket with QR code** ![Ticket with QR code](docs/screenshots/12-ticket-qr.png) | **Cancelled and refunded** ![Refunds page](docs/screenshots/13-refunds.png) |
| **Who booked an event** ![Bookings of an event](docs/screenshots/10-admin-bookings.png) | **Finding a ticket** ![Find a ticket page](docs/screenshots/11-find-ticket.png) |
| **Duplicate event code** ![Duplicate code error](docs/screenshots/07-admin-duplicate-code.png) | **Registration** ![Registration](docs/screenshots/01-register.png) |

<details>
<summary>On a phone</summary>

<img src="docs/screenshots/08-mobile-events.png" width="300" alt="Events page on a phone">
<img src="docs/screenshots/09-mobile-bookings.png" width="300" alt="My bookings on a phone">

</details>

## My AI Usage

### Tools

Claude Code (Claude Opus 5.5) in VS Code.

### How it was used

- **Planning:** I gave Claude the assessment PDF. It summarised the requirements and suggested
  this stack, and I chose to build with it.
- **Code and tests:** Claude wrote the backend, the frontend and the tests in this repository.
  For each feature it wrote the tests first, ran them to see them fail, committed them, and then
  wrote the code. The commits marked `(red)` and `(green)` show this.
- **Checking the tests:** Claude removed the database locks on purpose to see whether the
  concurrency tests would notice. One did not, so it was rewritten (see the commit "make the
  simultaneous cancellation test deterministic").
- **Checking the app:** Claude walked through the running app in a real browser, which also
  produced the screenshots.
- **Documentation:** Claude drafted this README and generated the test report.

Every commit made with AI names it as a co-author. The chat history is in [`prompts/`](prompts/).

### Reflection

<!-- TODO before submitting: replace this with your own words. What did you review or change,
     what did you learn, and how did AI affect the way you worked? -->
_To be written by the author._
