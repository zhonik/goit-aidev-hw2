# Sort the media list

## Goal

Users can order their media list by rating, completion date, creation time or title, for example to see their best-rated or most recently completed items first.

The task began as sorting by rating; the user added the other three fields.

## Behaviour

Done when:

### Sorting

- `GET /media` accepts `sort` with one of `rating`, `completedAt`, `createdAt` or `title`, and `order` with `asc` or `desc`. For example: `/media?sort=rating&order=desc`.
- `sort` without `order` uses the direction of the field: `desc` for `rating`, `completedAt` and `createdAt`, `asc` for `title`.
- `order` without `sort` applies to the creation time: `/media?order=asc` lists the oldest items first.
- Without both, the newest items come first, as today.
- One request sorts by one field.
- Sorting covers the whole list, before it is split into pages.
- Every sort can be combined with the status filter.

### Order

- **Missing values**: items without a rating come last when sorting by rating, and items without a completion date come last when sorting by completion date, in both directions.
- **Ties**: items with the same value of the sorted field go newest first by creation time, in both directions. So do the items without a rating, and the items without a completion date. Of items created at the same time, the one added last comes first.
- **Title**: dictionary order. Letter case does not matter, and Ukrainian letters take their places in the Ukrainian alphabet. In `asc`, titles go by their first character: punctuation and emoji, digits, Latin, Cyrillic, other scripts. For example: `1984`, `Arrival`, `dune`, `Zelda`, `Ґудзик`, `Дюна`, `Їжак`, `Ять`. `desc` reverses the whole order.
- **Apostrophes** (`'`, `’` and `ʼ`) are equivalent. Inside a word they do not affect the order: `П'ятий елемент` comes after `Пюре`. At the start of a title they count as punctuation. Titles that differ only by having an apostrophe are not equal, so they are not a tie.
- **Numbers in titles** are compared by value: in `asc`, `Dune 2` comes before `Dune 10`.

### Invalid requests

- An unknown query parameter gets a 400 error.
- An invalid `sort` or `order` value gets a 400 error, like an invalid `page`.

## Edge cases

- **Completed but not rated**: the item is placed with the other items without a rating.
- **Sorting by rating with the `planned` or `in_progress` filter**: the request succeeds and returns the filtered items, newest first, because none of them has a rating.

## Out of scope

- A type filter, title search and a rating filter.
- Changes to the rating rules, including clearing a rating with `rating: null`.
- Letting the user set the completion date.

## Open questions

1. `PRD.md` leaves open whether an item keeps its rating and completion date when it leaves `completed`. If it does, `planned` and `in_progress` items can have both. Do they then sort by those values? This does not block the feature: today both are erased, and this spec holds as written.
