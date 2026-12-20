# mediateka-api

REST API for personal media lists. Express 5, Prisma 7 + SQLite, Zod 4, TypeScript run directly by Node 24 (no build step).

## Docs

- `PRD.md`: product scope, business rules and open questions. Read it before you change behaviour in `src/auth` or `src/media`, add a feature, or add a rule.

## Reuse before you write

Each feature folder follows router → controller → service, with its Zod schemas in `*.schema.ts`. Extend these pieces; a new helper or schema is justified only when nothing below covers the case.

Request handling:

- `validate({ body, query, params })` in `src/middleware/validate.ts` validates input. Parsed `body` replaces `req.body`; parsed `query` and `params` land in `res.locals.query` and `res.locals.params`. Read them from `res.locals`, typed like `src/media/media.controller.ts`.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts` give the current user. The cookie helpers there (`readSessionToken`, `setSessionCookie`, `clearSessionCookie`) own the `session` cookie.
- Errors: throw `createError(status, message)` from `http-errors`, or a `ZodError`. `errorHandler` in `src/middleware/error-handler.ts` turns them into JSON (`400 {message, errors: {field: [...]}}` for Zod). Express 5 forwards rejected promises, so async handlers just throw.

Data and services:

- `prisma` from `src/db/prisma.ts` is the only DB client. Enums come from `generated/prisma/enums.ts`.
- `mediaSelect` in `src/media/media.service.ts` is the public shape of a media item. Select with it so `userId` stays out of responses.
- `applyCompletionRule` in `src/media/completion-rule.ts` is the single owner of `status`, `rating` and `completedAt`. Route every create and update through it.
- `hashToken` in `src/helpers/hash-token.ts` hashes session tokens; sessions are stored by hash only.
- `env` from `src/config/env.ts` is the validated environment. Add new variables to its schema and to `.env.example`.

Schemas (`src/auth/auth.schema.ts`, `src/media/media.schema.ts`):

- Auth: `registerSchema`, `loginSchema` (email is lowercased).
- Media: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`. Compose new schemas from these. Request bodies use `z.strictObject`.

## Checks

Run all three after a change; each passes on the current code:

```sh
npm run lint
npm run typecheck
npm run format:check
```

## Pitfalls

- Imports end in `.ts` (`./media.service.ts`). `tsconfig.json` sets `erasableSyntaxOnly`: use union types and plain classes, since Node strips types and cannot run `enum`, `namespace` or constructor parameter properties.
- `generated/prisma` is gitignored. If imports from it fail, the client is missing: `npm run setup` regenerates it.
- Scope every media query by `userId` (`where: { id, userId }`). Another user's item answers 404, the same as a missing one.
- `ratingSchema` rejects `null`, so a client cannot clear a rating through the API.
- `listMediaQuerySchema` is a plain `z.object`: unknown query parameters are ignored, while unknown body fields fail.
- `npm run db:reset` deletes all data in `dev.db` and reseeds it. Ask the user before running it, and before any migration or seed command.
