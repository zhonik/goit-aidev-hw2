# Filter and search the media list

## Goal

Users can narrow their media list to the items they need, for example completed books rated 4 or higher, or an item whose title they remember only in part.

The task began as a type filter; the user added title search and a rating filter.

## Behaviour

Done when:

### Type

- `GET /media` accepts `type` with one of `book`, `movie`, `series` or `game`, and returns only the items of that type. For example: `/media?type=book`.
- One request filters by one type.

### Title search

- `search` returns only the items whose title contains the given text anywhere, including inside a word: `юн` finds `Дюна`.
- Several words must follow each other in the title as they do in the request.
- Letter case does not matter: `дюна` finds `Дюна`.
- Apostrophes do not matter: `пятий` and `п'ятий` both find `Пʼятий елемент`.
- All other letters must match: `г` does not find `ґ`, and `e` does not find `é`.
- Spaces at both ends of the text are removed. After that it has 1 to 100 characters, like a title.

### Rating

- `minRating` and `maxRating` return only the items with a rating in that range, both ends included. For example: `/media?minRating=4`.
- Each can be used without the other. The same value in both selects one exact rating.
- Items without a rating do not match when either parameter is present.

### Combining

- `type`, `status`, `search`, `minRating` and `maxRating` can be used together: an item must match all of them.
- They can be combined with every sort. The order rules in `specs/sort-by-rating.md` stay the same.
- `totalItems`, `totalPages` and the pages count only the matching items.

### Invalid requests

These get a 400 error:

- a `type` that is unknown, empty or in another letter case (`Book`);
- a `search` that is empty, has only spaces or only apostrophes, or is longer than 100 characters;
- a `minRating` or `maxRating` that is empty or is not a whole number from 1 to 5;
- a `minRating` greater than `maxRating`;
- a `type`, `search`, `minRating` or `maxRating` given twice.

## Edge cases

- **Nothing matches**: the response is 200 with an empty `items` array, `totalItems: 0` and `totalPages: 0`. A rating range with `status=planned` or `status=in_progress` always gives this, because those items have no rating.
- **Completed but not rated**: the item is in the list without a rating filter and is left out with one.

## Out of scope

- Several types in one request.
- Several statuses in one request.
- A filter that selects the items without a rating.
- New types, and a ban on changing the type of an item.

## Open questions

1. `PRD.md` leaves open whether an item keeps its rating when it leaves `completed`. If it does, does the rating filter also return `planned` and `in_progress` items? This does not block the feature: today the rating is erased.
