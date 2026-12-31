# mediateka-api

REST API for personal media lists: Express 5, Prisma 7 on SQLite, Zod 4. Node 24 runs the `.ts` files directly; there is no build step.

## Docs

- `PRD.md`: business rules, planned changes and open product questions. Read it before adding or changing an endpoint, a validation rule, or anything about status, rating or completion date. When a task touches an open question there, ask the user.
- `ROADMAP.md`: read it when choosing the next task or when starting or finishing one.
- `specs/`: read the spec of a feature before implementing, changing or reviewing that feature.
- `docs/openapi.yaml`: the API description. When you change an endpoint, update it in the same change. `npm test` catches only a missing or extra route; fields, validation rules, responses and business rules are up to you.

## Checks

Run after every code change:

- `npm run typecheck`
- `npm run lint`
- `npm run format:check`
- `npm test`: takes over a minute. It deletes and recreates `test.db`; `dev.db` stays untouched.

New tests are optional in this project; the existing ones must keep passing.

## Reuse

Each feature is `router → controller → service` plus a schema file, as in `src/media/`. Extend these before writing something new:

| Need                             | Use                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Validate body, query or params   | `validate()` in `src/middleware/validate.ts`                                                                    |
| Protect a route                  | `authenticate` in `src/middleware/authenticate.ts`                                                              |
| Get the current user             | `getAuthUser(res)` in the same file                                                                             |
| Read, set or clear the cookie    | `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in the same file                                   |
| Hash a session token             | `hashToken()` in `src/helpers/hash-token.ts`                                                                    |
| Compute status, rating and date  | `applyCompletionRule()` in `src/media/completion-rule.ts`                                                       |
| Validate media fields            | `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` in `src/media/media.schema.ts`                           |
| Validate media requests          | `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema` in the same file        |
| Validate credentials             | `registerSchema`, `loginSchema` in `src/auth/auth.schema.ts`                                                    |
| Return an error                  | Throw `createError(status, message)` from `http-errors`, or a `ZodError` for a field; `errorHandler` formats it |
| Query the database, read the env | `prisma` in `src/db/prisma.ts`, `env` in `src/config/env.ts`                                                    |

Request and enum types come from the schemas (`z.infer`), and the enum values from `generated/prisma/enums.ts`.

## Gotchas

- **Node version**: `ERR_DLOPEN_FAILED` from `better-sqlite3` means the shell runs another Node version. Switch the shell to Node 24 (`fnm use`) and keep `node_modules` as it is.
- **Data loss**: `npm run db:reset` erases `dev.db`. Run it only when the user asks.
- **Validated input**: read the parsed query and params from `res.locals.query` and `res.locals.params`. `req.query` and `req.params` still hold raw strings; only `req.body` is replaced.
- **Ownership**: put `userId` in every `MediaItem` query. Another user's item must look missing (404).
- **Database constraints**: SQLite has no checks for enums, rating range or title length. Direct Prisma writes, including `prisma/seed.ts`, bypass Zod and the completion rule.
- **PATCH**: `update` in `src/media/media.service.ts` always writes status, rating and completion date, even for a title-only change. A new field in the completion rule must keep its current value when the request omits it.
- **New response fields**: a new `MediaItem` column reaches the API only after you add it to `mediaSelect` in `src/media/media.service.ts`.
- **TypeScript syntax**: use erasable syntax only (string unions or Zod enums in place of `enum`), and write local imports with the `.ts` extension.
