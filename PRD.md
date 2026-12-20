# mediateka-api: product requirements

## Product

mediateka-api is a REST API where a person keeps a personal list of books, movies, series and games: what they plan to start, what they are in the middle of, and what they have finished, with a rating for finished items. There is no frontend; clients call the API over HTTP.

## Users

Each user account belongs to one person. A user sees and changes only their own list. There are no roles, no admins and no sharing between users.

## Features

Accounts:

- Register with email and password; registering also signs the user in.
- Log in, log out, and get the current user.
- The API keeps the session in an HTTP-only cookie.

Media list:

- Add an item with a title, a type and a status, plus a rating if the item is completed.
- List own items, optionally filtered by status, page by page, newest first.
- Get, update and delete one own item.

No other features exist.

## Business rules

Confirmed by the product owner:

1. Each user is one person with one personal list.
2. Users never see each other's items.
3. Media types: book, movie, series, game.
4. A rating is an integer from 1 to 5.
5. Only completed items have a rating.
6. There are no other product rules.

Taken from the code, consistent with the rules above:

- Statuses: planned, in progress, completed. A new item is planned unless the client sends another status.
- An item becomes completed: the API records the completion date as the moment of that change. Clients cannot set the date.
- An item leaves completed: its rating and completion date are removed. A rating sent for a non-completed item is rejected.
- Updating a completed item that stays completed keeps its completion date and keeps the old rating unless a new one is sent.
- Any status can change to any other status; the type can change too.
- Titles may repeat, within one type and across types.
- Another user's item looks exactly like a missing item (not found).
- Email is unique per account and case-insensitive.

## Open questions

1. Must a completed item have a rating? The code allows a completed item without one.
2. Can a user remove the rating of a completed item? The code does not allow it today.
3. Can a user set or change the completion date, for example for a book finished years ago?
4. Are the technical limits in the code product rules: title up to 100 characters, password at least 8 characters, at most 100 items per page, sessions valid for 7 days?
5. Where and how will the API run in production (database, start script, CORS for a browser client)?
