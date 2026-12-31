# mediateka-api: product requirements

## Product

A REST API for keeping a personal list of books, movies, series and games: what the user plans, is in the middle of, and has completed. It has no frontend.

It is a homework project for a course on agentic development. It runs locally with fictional data; its users are the developer and any HTTP client they use.

## Core features

- **Account**: register, log in, log out, see the current user.
- **Media items**: create, view, update and delete. An item has a title, type, status, optional rating and completion date.
- **List**: the user's items in pages, with optional filters, title search and sorting.

## Business rules

These rules describe the current behaviour.

### Accounts and access

- An email belongs to one account and is stored in lower case.
- A password has at least 8 characters and at most 72 bytes in UTF-8.
- Registration also logs the user in.
- A session lasts 7 days from login. Activity does not extend it.
- A failed login gives the same message for an unknown email and a wrong password.
- Every media operation requires a session. Users see and change only their own items; another user's item is reported as not found.

### Media items

- The title has 1 to 100 characters after trimming.
- The type is `book`, `movie`, `series` or `game`.
- The status is `planned` (default), `in_progress` or `completed`. Any status can change to any other.
- Unknown fields in a request body are rejected. An update must contain at least one field.

### Completion

- The rating is a whole number from 1 to 5. It is optional and allowed only for `completed` items.
- When an item becomes `completed`, the server sets the completion date to the current time.
- While an item stays `completed`, its date is kept and its rating can be replaced.
- When an item leaves `completed`, its rating and completion date are erased.

### List

- Newest items come first, by creation time, unless the request asks for another order.
- The list can be sorted by rating, completion date, creation time or title, in both directions. The exact order is in `specs/sort-by-rating.md`.
- The list can be narrowed by type, status, a part of the title and a rating range, in any combination. The exact rules are in `specs/filter-by-type.md`.
- Unknown query parameters are rejected with a 400 error.
- A page has 20 items by default and 100 at most.

## Agreed changes, not implemented

Implement each one when a task asks for it.

- The user can set the completion date themselves, for example for a book read long ago.

The three statuses are final: the homework adds no others. The user left the details of rating to the implementer; the choice is to keep it optional and to let `rating: null` clear it, which is rejected today.

## Open questions

1. What are the homework tasks? They will arrive as separate prompts.
2. Are shared lists, user roles or a frontend planned?
3. When an item leaves `completed`, should its rating and date be kept, for example for a rewatch? To be decided during the work.
4. Are duplicates with the same title and type allowed? Today they are. To be decided during the work.
5. Can the type change after creation? Today it can. To be decided during the work.
6. Is permanent deletion acceptable, with no way to restore an item? This is how it works today. To be decided during the work.
7. Are the response format, the database schema or the dependencies off limits for changes?
