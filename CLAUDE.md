# mediateka-api

## Checks

Run all three before you report a change as done:

```sh
npm run typecheck
npm run lint
npm run format:check
```

When a change touches an endpoint, `docs/openapi.yaml` or the `/docs` page, also open `/docs` in a browser on a running server. In the report, list what you checked, what you saw and what you did not check.

## Reuse before you write new code

- `validate({ body, query, params })` (`src/middleware/validate.ts`) validates a route's input with Zod schemas.
- `authenticate` and `getAuthUser(res)` (`src/middleware/authenticate.ts`) protect a route and read the current user.
- `applyCompletionRule` (`src/media/completion-rule.ts`) is the single place for the status / rating / completedAt rule. Call it for every create and update of a media item.
- Add new response fields to `mediaSelect` (`src/media/media.service.ts`); it keeps `userId` out of responses.
- Build new media fields from the schemas in `src/media/media.schema.ts`.
- Env: `env` in `src/config/env.ts`. Read config from `env`, not from `process.env`.

## Traps

- `validate` writes parsed query and params to `res.locals.query` and `res.locals.params`. `req.query` and `req.params` stay raw strings. Only the body is replaced on `req.body`.
- Scope every media query by `userId` (`where: { id, userId }`). Another user's item must return 404, not 403.
- A rule violation that belongs to one field is thrown as a `ZodError` with that field's `path`. Then the client gets the same 400 shape as for a schema error (see `completion-rule.ts`).
- After you edit `prisma/schema.prisma`, run `npx prisma generate`.
- `npm run db:reset` wipes `dev.db` and reseeds it. `npm run format` rewrites files. Ask before you run either.

## Docs

- `PRD.md`: what the product does, for whom, its features, business rules and open questions. Read it before you change API behaviour, validation or a business rule, or add a feature. If a task touches an open question, ask the user first.
- `ROADMAP.md`: planned tasks in priority order. Read it when you choose the next task or when the user refers to a roadmap task.
- `specs/`: one spec per feature (goal, done when, edge cases, out of scope, open questions). Read the feature's spec before you plan or build it. If it has open questions, ask the user first.
- `docs/openapi.yaml`: the OpenAPI description of every endpoint, served at `/docs`. When you change an endpoint (route, input, response or error), update it in the same commit.
