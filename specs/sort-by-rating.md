# Spec: Sort the media list by rating

Roadmap task: "Sort the media list by rating". Sources: `PRD.md` and the product owner's answers.

## Goal

A user sees their best-rated items first: `GET /media` can sort the list by rating. A client that does not ask for a sort gets the list in today's order. Sorting works together with the status filter and pagination.

## Done when

### The `sort` param

- `GET /media` takes an optional query param `sort` with one of two values:
  - `newest`: today's order, newest first. This is the default.
  - `rating`: highest rating first.
- Without `sort`, the response is the same as today, item for item.

### The `rating` order

- Items with a rating come first, from 5 down to 1.
- Items without a rating come last, whatever their status. This includes completed items without a rating.
- Items with the same rating, and the items without a rating, are ordered newest first, as in `newest`.
- The same request on the same data always gives the same order, so consecutive pages have no repeats and no gaps.

### With other params

- `sort` combines with `status`, `page` and `perPage`: the list is filtered, then sorted, then split into pages. For example, `?status=completed&sort=rating&page=2` is the second page of completed items, best-rated first.
- `totalItems` and `totalPages` do not depend on `sort`.
- The response keeps its current shape: `items`, `page`, `perPage`, `totalItems`, `totalPages`. It does not echo `sort`, just as it does not echo `status`.

### Invalid values

- Any other value (such as `title` or `RATING`) and an empty value (`?sort=`) get `400` with the usual shape and the message under `errors.sort`, as an invalid `status` does today.
- Only a missing `sort` means `newest`.

### Docs

- `docs/openapi.yaml` describes `sort` on `GET /media`: its values, its default, the `rating` order and the `400`.
- `PRD.md`:
  - the List feature mentions sorting by rating;
  - open question 6 no longer asks about sorting by rating. A type filter, title search and other sort orders stay open.

## Edge cases

- A list where no item has a rating, sorted by `rating`, comes in the `newest` order.
- `?status=planned&sort=rating` comes in the `newest` order, because planned items have no rating.
- `sort` sent twice (`?sort=rating&sort=newest`) gets `400`, as `status` sent twice does today.
- A page past the end with `sort=rating` gets an empty `items` list, as it does today without `sort`.
- Each request shows the list as it is at that moment. If an item's rating changes between two page requests, the item can move to another page, so the client may see it twice or miss it. This is accepted: `newest` behaves the same when an item is created or deleted between page requests.

## Out of scope

- The type filter: the next roadmap task.
- Other sort orders: by title, by completion date, oldest first.
- Lowest rating first.
- Title search.
- Any change to rating rules, such as whether a rating is required on completion (`PRD.md` open question 4).
- Remembering the chosen sort between requests: the client sends `sort` with each request.
- Snapshots of the list or cursor-based pagination.

## Open questions

None. The owner has answered all of them.
