# mediateka-api

REST API (no frontend) for a personal list of books, movies, series and games.
It is built with Express 5, Prisma 7 on SQLite, Zod 4 and session-cookie auth.
Node runs the TypeScript directly, with no build step.

## Checks

Run all three before you report a change as done:

```sh
npm run typecheck
npm run lint
npm run format:check
```

## Reuse before you write new code

Helpers:

- `validate({ body, query, params })` (`src/middleware/validate.ts`) validates a route's input with Zod schemas.
- `authenticate` and `getAuthUser(res)` (`src/middleware/authenticate.ts`) protect a route and read the current user.
- `setSessionCookie` / `clearSessionCookie` / `readSessionToken` (`src/middleware/authenticate.ts`) handle the session cookie.
- `hashToken` (`src/helpers/hash-token.ts`) hashes a session token. Only the hash goes in the DB.
- `applyCompletionRule` (`src/media/completion-rule.ts`) is the single place for the status / rating / completedAt rule. Call it for every create and update of a media item.
- `mediaSelect` (`src/media/media.service.ts`) sets the response fields of a media item. It keeps `userId` out of responses.
- `createError(status, message)` from `http-errors` produces non-validation errors. `errorHandler` (`src/middleware/error-handler.ts`) turns it into JSON.

Schemas (Zod):

- Auth: `registerSchema`, `loginSchema` in `src/auth/auth.schema.ts`.
- Media: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema` in `src/media/media.schema.ts`. Inside that file, build new fields from the private `titleSchema` too.
- Env: `env` in `src/config/env.ts`. Read config from `env`, not from `process.env`.

## Traps

- `validate` writes parsed query and params to `res.locals.query` and `res.locals.params`. `req.query` and `req.params` stay raw strings. Only the body is replaced on `req.body`.
- Scope every media query by `userId` (`where: { id, userId }`). Another user's item must return 404, not 403.
- A rule violation that belongs to one field is thrown as a `ZodError` with that field's `path`. Then the client gets the same 400 shape as for a schema error (see `completion-rule.ts`).
- Body schemas are `z.strictObject`, so an unknown field gives 400. `listMediaQuerySchema` is a plain `z.object`, so unknown query params are ignored.
- Relative imports end in `.ts`, and Prisma types come from `generated/prisma/` (git-ignored). After you edit `prisma/schema.prisma`, run `npx prisma generate`.
- `npm run db:reset` wipes `dev.db` and reseeds it. `npm run format` rewrites files. Ask before you run either.
- `.env` holds local config. Read `.env.example` to see the variables.

## Docs

- `PRD.md`: what the product does, for whom, its features, business rules and open questions. Read it before you change API behaviour, validation or a business rule, or add a feature. If a task touches an open question, ask the user first.
