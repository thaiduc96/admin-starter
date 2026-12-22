# CLAUDE.md

Admin front end to start projects from: a React SPA that talks to any backend through `contract/openapi.yaml`. Humans' docs are in `README.md` (English) and `docs/` (Vietnamese).

## Commands

```bash
npm run dev            # sample data, no backend; admin@example.test / password
npm run check          # what CI runs: format, lint, contract lint, types, tests
npm run format         # fix formatting
npm run api:types      # after every change of contract/openapi.yaml
npx vitest run src/test/app.test.tsx -t "permissions"
```

## Rules

- The contract comes first: change `contract/openapi.yaml`, regenerate `src/api/schema.d.ts` (never edit it by hand), then the mock, then the screen. `contract/conformance.test.ts` must pass against the mock.
- A new list screen copies `src/features/products`; a full-page form copies `src/features/users/user-form-page.tsx`; a report copies `src/features/reports`. Steps: `docs/new-screen.md`.
- No text in components: add it to `src/locales/vi.ts` (the source of truth) and `en.ts`.
- No raw colours: use the tokens of `src/styles/app.css`. `src/lib/accent.ts` derives the ones that depend on the user's main colour.
- List state (page, sort, filters, open form) lives in the address, not in `useState`.
- `src/components/ui` is shadcn/ui as generated. Wrap it instead of editing it.
- Hiding a button is not security; the backend checks every permission.

## Gotchas

- Every form calls `useUnsavedChangesGuard` and leaves with `leave(...)` after a save. It tells the open form by the path, `?form=` and `?tab=`.
- A mutation behind a form sets `meta: { showsFieldErrors: true }`; without it a 422 also shows as a toast.
- `public/theme.js` paints the theme before the app loads (the CSP forbids an inline script). Keep it in step with `src/app/theme.tsx`.
- `src/main.tsx` tests `import.meta.env.VITE_API_MOCK` literally so the build can drop the mock. Going through `config` would ship it.
- Toasts render outside the router: no `<Link>` in them, use an `action` with `useNavigate`.
- `<Navigate>` cannot take a path that carries its own search; the login page uses `router.history.replace`.
- `useMe()` reads the context of `AppLayout`, so it works only on pages behind the login.
- Do not name a route after a file or folder of the project root: the dev server would serve that file.
- TypeScript stays on 5.x: openapi-typescript does not support a newer one yet.
