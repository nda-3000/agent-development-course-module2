# PRD: mediateka-api

## Product

mediateka-api is a REST API. A person uses it to keep a personal list of books, movies, series and games. It has no frontend; clients call it over HTTP (for example with curl).

## Users

Each user is one person who keeps their own list. Users never see each other's items. There are no roles and no admin.

## Features

- **Account:** register (signs the user in at once), log in, log out, get the current user.
- **Media items:** create, read, update and delete items in the user's own list.
- **List:** list the user's items, newest first or by rating (highest first, unrated last), with an optional status filter and pagination.

There are no other features.

## Business rules

Confirmed by the product owner:

1. Every item belongs to one user. Only that user can see or change it.
2. A rating is an integer from 1 to 5.
3. Only completed items have a rating.

Taken from the code. These are current behaviour; the owner has not confirmed them as product rules:

4. An item type is one of: book, movie, series, game.
5. An item status is one of: planned, in_progress, completed. A new item is planned by default.
6. A title is 1 to 100 characters after trimming spaces.
7. When an item becomes completed, the API sets `completedAt` to the current time. The client cannot set it.
8. While an item stays completed, `completedAt` does not change, and the rating can be replaced.
9. When an item leaves completed, its rating and `completedAt` are cleared.
10. A rating sent for an item that is not completed is rejected (400).
11. An email is unique and stored in lower case. A password has at least 8 characters.
12. A session lasts 7 days from login and is not extended by use.
13. Another user's item answers 404, as if it does not exist.
14. A list page has 1 to 100 items, 20 by default.

## Open questions

The owner has not decided these yet. Ask before you change behaviour in any of them:

1. Can a user remove the rating of a completed item? Today, `rating: null` is rejected, so the only way is to leave completed.
2. Should leaving completed silently clear the rating and `completedAt` (rule 9)?
3. Can a user set a past completion date?
4. Is a rating required when an item becomes completed? Today it is optional.
5. Are duplicate titles allowed, including of the same type? Today they are.
6. Does the list need a type filter, title search or other sort orders besides newest first and by rating?
7. Should unknown query params be rejected like unknown body fields? Today they are ignored.
8. Are account features in scope: login rate limits, password change, account deletion, log out from all sessions, a production start script?
