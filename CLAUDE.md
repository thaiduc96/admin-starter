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
- List state (page, sort, filters, open details `?view=`, open form `?form=`) lives in the address, not in `useState`. Open and close panels with `usePanels`.
- `src/components/ui` is shadcn/ui as generated. Wrap it instead of editing it. One exception: `sidebar.tsx` takes the two hidden texts of the phone menu from the locales (`nav.main`, `nav.mainHint`), because no prop reaches them. Put that back after generating it again.
- Hiding a button is not security; the backend checks every permission.

## Gotchas

- Two addresses: `config.basePath` is where the app is opened (`<meta name="base-path">`, which a backend may rewrite), `import.meta.env.BASE_URL` is where the built files are. Links and API calls use the first, files of `public/` the second.
- Search params are plain (`?view=12`); only a value that starts with `[`, `{` or `"` is JSON. So an id arrives in the schema as a number: declare it, and any free text, with `optionalText` of `list-search.ts`.
- `src/app/new-release.ts` reloads once when a page's file is gone after a deploy. A missing file must answer 404, never `index.html`.
- A new filter goes into `search.ts` and into `NO_FILTERS` of its page; without the second, "clear filters" leaves it on.
- An export of the page or of ticked rows sends the ids with `sort` only (`useListExport`): a ticked row may be on another page, or hidden by filters that came later, e.g. with the back button.
- After a delete, close the panel of that record and leave its own query out of the invalidation, then remove that query (`useRefresh` in `src/features/products/api.ts`). Otherwise the app asks for a record that is gone, or shows it again from the cache.
- After a 404 or 409 `src/app/query-client.ts` reads everything on screen again, because the page showed something that is not true any more. A record under an open form stays as it was (`READ_FOR_FORM`).
- A form with a file in it goes through `multipart(...)`; openapi-fetch would send JSON.
- Dates and times are shown in Vietnam time (`src/lib/format.ts`), like the days the API filters by.
- Every form calls `useUnsavedChangesGuard` and leaves with `leave(...)` after a save. It tells the open form by the path, `?form=` and `?tab=`.
- `useStartOver` is behind "Reset" and "Save and add another": it resets the form in place, so everything a form holds, files included, has to be in react-hook-form and not in `useState`.
- A mutation behind a form sets `meta: { showsFieldErrors: true }`; without it a refusal (422 or 409) also shows as a toast. The form shows `errors.root` itself, with `FormError`; `FormSheet` and `FormPage` take it as `error`.
- When the session ends, the page stays and `SessionDialog` lies over it, so nothing typed is lost. `src/app/session.ts` holds the rules: a 401 only makes the app ask `/auth/me`, and the answer marks the account as `hasEnded`; the same account goes on where it was; another one empties the query cache and starts at `/`. The layout asks `/auth/me` again on every return to the window. Never set `ME_KEY` to null, close or navigate because of a 401.
- The record of an edit form is read with `READ_FOR_FORM`, never taken from a list, and its `version` goes back with the save. Reading it again under an open form would switch that check off.
- Build a drawer on `Drawer` and any other dialog on `Modal`: they give the focus back, stay open when a toast is clicked, and speak the user's language.
- `public/theme.js` paints the theme before the app loads (the CSP forbids an inline script). Keep it in step with `src/app/theme.tsx`.
- `src/main.tsx` tests `import.meta.env.VITE_API_MOCK` literally so the build can drop the mock. Going through `config` would ship it.
- Toasts render outside the router: no `<Link>` in them, use an `action` with `useNavigate`.
- `<Navigate>` cannot take a path that carries its own search; the login page uses `router.history.replace`.
- `useMe()` reads the context of `AppLayout`, so it works only on pages behind the login.
- Do not name a route after a file or folder of the project root: the dev server would serve that file.
- TypeScript stays on 5.x: openapi-typescript does not support a newer one yet.
