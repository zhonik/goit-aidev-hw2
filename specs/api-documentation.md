# API documentation

## Goal

A developer can learn the whole API and try it from a browser, and the description stays true to the code as endpoints change.

## Behaviour

Done when:

### Page and file

- `/docs` opens a Swagger UI page without a session.
- `/docs/openapi.yaml` returns the OpenAPI description without a session, so that a client such as Postman can import it by URL. It is the content of `docs/openapi.yaml` in the repository.
- The page has a link to `/docs/openapi.yaml`.
- "Try it out" sends real requests to the API for every described endpoint, including create, update and delete.
- After a login or registration through the page, the next requests from the page use that session.

### Description

- Every account and media endpoint is described: its input with the limits, its successful responses, and its expected errors (400, 401, 404, 409) with examples.
- The rules from "Business rules" in `PRD.md` that a client can observe are stated at the endpoints they affect. For example: a rating is allowed only for `completed` items, the server sets the completion date, and another user's item gives 404.

### Staying up to date

- `CLAUDE.md` has a rule: a change to an endpoint updates `docs/openapi.yaml` together with the code.
- `npm test` fails when a route exists in the code but not in the description, or in the description but not in the code.

## Edge cases

- **No session**: the page still opens. A media request sent from it gets 401, as from any other client.
- **Real data**: requests from the page change the data in `dev.db`, and a delete is permanent.
- **No internet**: the page works fully. New npm packages are allowed for this feature.
- **Field or validation change**: `npm test` does not detect that the description is out of date. The rule in `CLAUDE.md` covers this case.
- **Current behaviour that is due to change**: describe what the API does today. For example, unknown query parameters are ignored and `rating: null` is rejected.

## Out of scope

- Changes to the behaviour of existing endpoints. Report bugs found on the way to the user and leave them unfixed.
- Everything in "Agreed changes, not implemented" in `PRD.md`, including any mention of it in the description. Each of those tasks adds its own part to the description.
- Automatic comparison of fields, validation rules or real responses with the description.

## Open questions

1. Which language is the text of the description in? Proposed: English, like the other documents in the repository.
2. Are `/docs` and `/docs/openapi.yaml` themselves listed in the description and covered by the route check? Proposed: no, only the account and media endpoints.
3. Are errors outside 400, 401, 404 and 409 described, such as 500? Proposed: no.
4. Does `README.md` mention the page? Proposed: yes, its address in one line.
