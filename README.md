# Admin Starter

A template for admin front ends. It is a standalone React app that talks to its backend through one API contract, [`contract/openapi.yaml`](contract/openapi.yaml), so the backend can be written in Go, Rust, Ruby, PHP or anything else that speaks HTTP.

Built with React 19, TypeScript, Vite, TanStack Router and Query, Tailwind CSS and shadcn/ui.

## Quick start

You need Node 24 or later. You do not need a backend: in development the API is mocked in the browser.

```bash
npm install
npm run dev
```

Open the address printed in the terminal and sign in with one of the sample accounts:

| Email                 | Password   | Access                       |
| --------------------- | ---------- | ---------------------------- |
| `admin@example.test`  | `password` | Everything                   |
| `viewer@example.test` | `password` | Read-only access to products |

The interface starts in Vietnamese. To switch to English, use the user menu or the settings page. Changes to the sample data are lost when you close the tab.

## What's included

- **Accounts:** password and Microsoft sign-in, password change, profile with avatar
- **Administration:** users, roles with a permission table, and an activity log. Users and the log can be saved as a file
- **Dashboard:** key figures and charts
- **Sample list screen (products):** search, filters by value, text, day or minute, sorting, paging, selection across pages, details in a side panel that has its own address, image upload, Excel import, and export of everything that matches, one page or the selected rows. Imports and exports run in the background
- **Sample report:** grouping, date range, chart, table with totals, CSV export and printing
- **Notifications:** unread filter, mark one or all as read
- **Two form styles:** a side drawer (products, roles) and a full page (users), both with "Reset" and "Save and add another"
- **Navigation:** quick search with ⌘K or Ctrl K, and error pages
- **Appearance:** light and dark themes, Vietnamese and English, layouts for phones and tablets, and a main colour that each user can choose and that is saved to their account

Microsoft sign-in needs a real backend, so the sample login page does not show it.

## Start a new project

1. Click **Use this template** on GitHub, or run the command below. Then change `name` in `package.json`.

   ```bash
   gh repo create <org>/<project> --private --clone --template thaiduc96/admin-starter
   ```

2. Set the app's name and default colour in `.env`. See [theming](docs/theming.md).
3. Build a backend that follows the contract. See the [backend guide](docs/backend-guide.md), and [Laravel](docs/laravel.md) if the app goes into a Laravel project.
4. Add your own screens, then remove the sample products. See [adding a screen](docs/new-screen.md).
5. Deploy it. See [deployment](docs/deployment.md).

The guides in `docs/` are in Vietnamese.

## Connect a real backend

Create `.env.development.local`, which git ignores:

```bash
VITE_API_MOCK=false
API_PROXY_TARGET=http://127.0.0.1:8000
```

`.env.local` is not enough here: `.env.development` turns the mock API on, and Vite gives it priority.

Restart `npm run dev`. The dev server now forwards every `/api` request to that backend. The browser sees a single origin, as in production, so session cookies work without CORS.

To check that a backend follows the contract, run the contract tests against it:

```bash
API_URL=http://127.0.0.1:8000/api/v1 \
API_EMAIL=admin@example.test API_PASSWORD=... \
npm run test:contract
```

> [!WARNING]
> These tests create and delete records. Run them only against a test database, with an account that has every permission.

## Configuration

The defaults are in `.env`. Override them in `.env.local` or in the build environment. A Docker build ignores `.env.local` and accepts only `VITE_APP_NAME` and `VITE_ACCENT_COLOR`, as build arguments; change the others in `.env`.

| Variable            | Default         | Purpose                                                                                                                             |
| ------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_APP_NAME`     | `Admin Starter` | Name shown in the app                                                                                                               |
| `VITE_ACCENT_COLOR` | `#f26524`       | Main colour until a user picks another                                                                                              |
| `VITE_BASE_PATH`    | `/`             | Folder the app is served from, with a slash at both ends. A backend can change it at run time, see [deployment](docs/deployment.md) |
| `VITE_API_URL`      | `/api/v1`       | Base URL of the API. Without a slash in front (`api/v1`), it is below the folder of the app                                         |
| `VITE_API_MOCK`     | `false`         | `true` uses the mock API; `.env.development` sets it for `npm run dev`                                                              |
| `API_PROXY_TARGET`  | not set         | Backend that the dev server forwards the API to                                                                                     |

`VITE_*` values are built into the app and visible in the browser, so never put a secret in them. Never deploy a build made with `VITE_API_MOCK=true`: anyone could sign in with the sample accounts.

## Commands

| Command                 | What it does                                                               |
| ----------------------- | -------------------------------------------------------------------------- |
| `npm run dev`           | Start the development server                                               |
| `npm run build`         | Check types and build for production into `dist/`                          |
| `npm run check`         | Check formatting, lint, contract and types, then run the tests, as CI does |
| `npm run format`        | Fix formatting                                                             |
| `npm test`              | Run all tests, with the contract tests against the mock API                |
| `npm run test:contract` | Run only the contract tests, against the mock API or a real backend        |
| `npm run api:types`     | Regenerate `src/api/schema.d.ts` after changing the contract               |

## Project structure

```text
contract/          API contract and the tests that check a backend against it
docker/            nginx configuration for the Docker image
docs/              guides (in Vietnamese)
public/            favicon, early theme script and the mock API's service worker
src/api/           API client and the types generated from the contract
src/app/           router, authentication, permissions, navigation, theme, i18n
src/components/    shared components (ui/ holds shadcn/ui)
src/features/      one folder per screen
src/hooks/         shared React hooks
src/lib/           helpers: colours, CSV, files, formatting
src/locales/       Vietnamese and English text
src/mocks/         mock API
src/styles/        global styles and colour tokens
src/test/          app tests
```
