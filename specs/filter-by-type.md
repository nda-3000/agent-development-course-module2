# Spec: Filter the media list by type

Roadmap task: "Filter the media list by type". Sources: `PRD.md` and the product owner's answers.

## Goal

A user sees only one kind of item, such as only their books: `GET /media` can filter the list by type. A client that does not ask for a type gets all types, as today. The type filter works together with the status filter, sorting and pagination.

## Done when

### The `type` param

- `GET /media` takes an optional query param `type` with one of the item types: `book`, `movie`, `series`, `game`.
- With `type`, the list holds only items of that type.
- Without `type`, the list holds items of all types, the same as today.
- One request filters by one type.

### With other params

- `type` combines with `status` by AND: `?type=book&status=completed` lists only completed books.
- `type` combines with `sort`, `page` and `perPage`: the list is filtered, then sorted, then split into pages. For example, `?type=movie&sort=rating&page=2` is the second page of movies, best-rated first.
- `totalItems` and `totalPages` count only the items that match the filters.
- The response keeps its current shape: `items`, `page`, `perPage`, `totalItems`, `totalPages`. It does not echo `type`, just as it does not echo `status` or `sort`.

### Invalid values

- An unknown value (`?type=podcast`), a value in another case (`?type=Book`) and an empty value (`?type=`) get `400` with the usual shape and the message under `errors.type`, as an invalid `status` or `sort` does today.
- `type` sent twice (`?type=book&type=movie`) gets `400`, as `status` sent twice does today.
- Only a missing `type` means all types.

### Docs

- `docs/openapi.yaml` describes `type` on `GET /media`: its values, that it is optional, how it combines with the other params, and the `400`.
- `PRD.md`:
  - the List feature mentions the type filter;
  - open question 6 no longer asks about a type filter. Title search and other sort orders stay open.

## Edge cases

- A user with no items of the requested type gets `200` with an empty `items` list, `totalItems: 0` and `totalPages: 0`.
- `?type=book&type=book` (the same value twice) gets `400`, because the param is sent twice.
- A page past the end with `type`, such as `?type=book&page=99`, gets `200` with an empty `items` list, as it does today without `type`. `totalItems` and `totalPages` still describe the filtered list.
- Each request shows the list as it is at that moment. If an item's type changes between two page requests, the item can move in or out of the filtered list, so the client may see it twice or miss it. This is accepted, as it is for a changed rating in the sort-by-rating spec.

## Out of scope

- Several types in one request.
- Title search.
- New sort orders.
- Counts per type, such as "12 books, 5 movies".
- Any change to the set of types: new types or renamed types.
- Snapshots of the list or cursor-based pagination.

## Open questions

None. The owner has answered all of them.
