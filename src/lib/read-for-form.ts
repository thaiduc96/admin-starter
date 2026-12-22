/**
 * Query options for the record a form starts from: what is stored now, never an older copy. It then stays as
 * it was while the form is open, even when everything else is read again. The form sends its `updated_at`
 * back as `seen_updated_at`, so the server can refuse when somebody else was faster.
 */
export const READ_FOR_FORM = {
  gcTime: 0,
  staleTime: ({ state }: { state: { data: unknown } }) => (state.data === undefined ? 0 : 'static'),
} as const
