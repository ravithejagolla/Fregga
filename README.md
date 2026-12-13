# Till - Personal Expense Log

Till is a full-stack MERN application for recording and reviewing personal spending. Users can add, edit, and delete expense lines, filter them by merchant or category, navigate months, and view category totals.

## Practical Problem

Personal expense records are often scattered across notes or spreadsheets. Till provides one focused log for recording spending, grouping monthly costs by category, and filtering or sorting entries quickly.

## Features

- Create, update, and delete expenses
- Filter expenses by month, category, and merchant
- Sort expenses by date or amount
- View monthly totals and category summaries
- Client-side and API validation with field-level errors
- Empty states and optional sample expense data
- Health endpoint for API availability checks

## Technologies

- MongoDB and Mongoose
- Express.js
- React 19 and Vite
- Node.js
- Node test runner and Supertest
- MongoDB Memory Server

## Architecture

```text
client/                  React/Vite frontend
  src/
    api.js               API client
    components/          Expense form, ledger, and summary UI
server/
  src/
    app.js               Express application
    index.js             Server startup and MongoDB connection
    routes/              Expense REST endpoints
    lib/                 Validation and presentation helpers
    models/              Mongoose expense model
    middleware/          Shared error handling
  tests/                 API integration tests
```

The frontend calls `/api/expenses`; Vite proxies `/api` to the Express server during local development. Production deployments can set `VITE_API_URL` to the public API base URL.

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB, local or MongoDB Atlas

## Installation

Clone the repository and install dependencies:

```bash
npm --prefix server install
npm --prefix client install
```

Copy the environment templates:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows Command Prompt, use `copy` instead of `cp`.

Configure `server/.env`:

```env
PORT=Your PORT
MONGODB_URI=Your Database URL
CLIENT_ORIGIN=Your Client origin
```

Configure `client/.env` only when the frontend and API do not use Vite's local proxy:

```env
VITE_API_URL=Your API URL
```

Never commit `.env` files or credentials. `.gitignore` excludes local environment files and `*.env.example` is provided for setup.

## Run Locally

Start MongoDB, then start the API:

```bash
npm --prefix server run dev
```

Start the React application in a second terminal:

```bash
npm --prefix client run dev
```

Open `http://localhost:5173`. The API health check is available at `http://localhost:5000/api/health`.

## Production Build

```bash
npm --prefix client run build
```

The built frontend is written to `client/dist`. Configure hosting so `/api` routes to the Express API, or set `VITE_API_URL` before building.

## Deployed Application

- Frontend: https://freggatill.netlify.app/
- Backend: https://fregga.onrender.com/

## Testing

Run the API integration suite:

```bash
npm --prefix server test
```

The suite uses `mongodb-memory-server`, so it does not modify a configured application database. It covers health, creation, validation, filtering, summaries, updates, deletion, and malformed requests.

Run the frontend checks:

```bash
npm --prefix client run lint
npm --prefix client run build
```

## API Summary

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Report API availability |
| GET | `/api/expenses` | List/filter/sort expenses |
| GET | `/api/expenses/summary` | Summarize totals by category |
| GET | `/api/expenses/:id` | Read one expense |
| POST | `/api/expenses` | Create an expense |
| PATCH | `/api/expenses/:id` | Update an expense |
| DELETE | `/api/expenses/:id` | Delete an expense |

Validation rejects invalid categories, amounts with more than two decimal places, impossible dates, dates more than one day in the future, and unknown or malformed resource identifiers.

## Screenshots and Demo

### Monthly Expense Ledger

![Till monthly expense ledger](docs/screenshots/till-expense-ledger.png)

The screen shows the monthly total, category breakdown, merchant search, sorting, and expense ledger.

## Code0 VS Code Extension Experience

Code0 (https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used to assist development and debugging. Code0 suggestions were reviewed and validated before implementation.

1. **Bug Hunter:** Used the Bug Hunter workflow to inspect application behavior and identify defects in API responses and frontend state handling. Suspected issues were reproduced locally, traced through the request flow, and corrected only after verification.
2. **Security Review:** Used Code0 security-review support to examine CORS configuration, environment variables, request validation, MongoDB identifiers, and error responses. The review resulted in explicit production-origin handling and no exposed credentials in the README or source.
3. **Git Graph:** Used Git Graph to track branch history and commits, review changes before submission, and confirm that deployment and documentation updates remained separated and understandable.
4. **Application understanding:** Code0 helped map the React/Vite frontend, Express route handlers, Mongoose model, and environment configuration. The request flow was independently verified through `client/src/api.js`, `server/src/app.js`, and `server/src/routes/expenses.js`.
5. **API, debugging, and testing:** Code0 assisted with route structure, environment configuration, test coverage ideas, and debugging. Final fixes were validated using the Supertest suite, frontend lint, a production build, and live health/API checks.

## Known Limitations

- Authentication and multi-user accounts are not included.
- Expense records are not paginated; the API has a fixed list limit.
- There is no CSV/PDF export or receipt upload.
- No automated end-to-end browser suite is included.
- MongoDB must be running or reachable through `MONGODB_URI`.
