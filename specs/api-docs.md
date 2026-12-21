# Spec: API documentation

Roadmap task: "API documentation". Sources: `PRD.md` and the product owner's answers.

## Goal

A client developer learns the whole API from one page served by the app: what each endpoint accepts, what it returns and which errors it gives. On the same page they log in as the demo user and run real requests. The description lives in `docs/openapi.yaml` and stays in step with the code.

## Done when

### The page

- `GET /docs` serves a Swagger UI page built from `docs/openapi.yaml`.
- `GET /docs/openapi.yaml` serves the description file itself.
- Both answer without a session, in every environment (`development`, `test`, `production`).
- The page works without internet access: the server serves every file the page needs, and the page loads nothing from an external site.

### The description

- `docs/openapi.yaml` is a valid OpenAPI document.
- It covers every endpoint of the API, and only those:
  - `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
  - `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`
- For each endpoint it shows:
  - what it accepts: path params, query params and body, with their constraints (types, enums, lengths, ranges, defaults, required fields);
  - what it returns on success: status code and body;
  - every error status code the endpoint returns today, such as `400`, `401`, `404` and `409`. The one exception: the `400` for malformed JSON is described once in the introduction and on the endpoints that take a body, not on `POST /auth/logout` and the `GET` endpoints, which answer it only if a client sends them a broken JSON body.
- Error bodies have their exact shape:
  - `400`: `{ message, errors }`, where `errors` maps a field name (or `body`) to a list of messages;
  - every other error: `{ message }`.
- Each kind of error has one example, such as a `400` for a `rating` on an item that is not completed.
- Business rules that a schema cannot show are in the endpoint's text, such as how `status` changes set or clear `rating` and `completedAt`.
- It describes the API as it behaves today. Rules that `PRD.md` lists as not confirmed appear as plain current behaviour, without a confirmed / not confirmed mark.
- `/media/*` and `GET /auth/me` are marked as protected by the `session` cookie, so the page shows them with a closed padlock.

### Try it out

- The `POST /auth/login` example comes filled in with the demo user's email and password from `README.md`, in every environment. A user logs in with "Try it out" and "Execute" and types nothing.
- After that, requests from the page to protected endpoints carry the `session` cookie and succeed.
- The page has no field for a token: the session lives only in the cookie. There is no Authorize button. A lock is an icon, not a control: neither a click nor the keyboard opens anything from it.

### Keeping it in step with the code

- `npm test` fails when the method + path pairs of the app and of `docs/openapi.yaml` differ, in either direction. The app's pairs include routes on the app itself and on nested routers.
- `npm test` fails when `docs/openapi.yaml` is not valid OpenAPI.
- The Docs section of `CLAUDE.md` has a line: when you change an endpoint, update `docs/openapi.yaml` in the same commit.
- `README.md` has a section that says where to open the documentation.

## Edge cases

- A protected request from the page without logging in, after logout, or after the session expired gets `401`, as documented.
- A request from the page with invalid input gets the documented `400` shape.
- If the database has no demo user (not seeded), login from the page gets `401`. The page still loads.
- `GET /docs` and `GET /docs/openapi.yaml` answer even when the request carries an expired or unknown `session` cookie.
- The method + path check treats `/media/{id}` in the description and `/media/:id` in the app as the same path.
- Any other path under `/docs` (such as `/docs/foo`) answers like any unknown path: `404` `{ "message": "Route not found" }`. The exception is the files the Swagger UI page itself needs, which the server serves under `/docs`.
- The method + path check ignores everything under `/docs`: the page, the description file and the page's files.
- A route path the check cannot compare (anything beyond literal segments and `:name` params, such as `*splat` or an optional `{...}` group) makes `npm test` fail with "Unsupported route path", so the check gets a rule for it before the route ships.
- The check compares only methods and paths. Fields, status codes and rules are kept in step by the person who changes the endpoint.

## Out of scope

- Any change to API behaviour. Odd behaviour found while writing the description goes into the task report; the code stays as is.
- Sorting the list by rating and filtering it by type: separate roadmap tasks, which update the description themselves.
- Anything under `/docs` in the description.
- A generic `500` response on every endpoint.
- Client (SDK) generation from the description.
- API versions (`/v1`) and versioned documentation.
- Publishing the documentation anywhere outside this server.

## Open questions

None. The owner has answered all of them.
