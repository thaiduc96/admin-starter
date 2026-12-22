import { z } from 'zod'

// Zod otherwise compiles its checks with `new Function`, which the Content-Security-Policy forbids.
// Imported before anything that builds a schema.
z.config({ jitless: true })
