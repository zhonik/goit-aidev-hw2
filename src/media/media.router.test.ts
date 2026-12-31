import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  it("combines the filters with a sort and counts only the matches", async () => {
    const completed = { type: "book", status: "completed" };
    const items = [
      { ...completed, title: "Дюна 1", rating: 4 },
      { ...completed, title: "Дюна 2", rating: 5 },
      { ...completed, title: "Дюна 3", rating: 3 },
      { ...completed, title: "Дюна 4" },
      { ...completed, title: "Гіперіон", rating: 5 },
      { ...completed, title: "Дюна", type: "movie", rating: 5 },
      { title: "Дюна", type: "book" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }

    const res = await agent.get("/media").query({
      type: "book",
      status: "completed",
      search: "дюна",
      minRating: 4,
      maxRating: 5,
      sort: "rating",
      perPage: 1,
      page: 2,
    });

    expect(res.body).toMatchObject({
      items: [{ title: "Дюна 1" }],
      totalItems: 2,
      totalPages: 2,
    });
  });

  it("leaves out items without a rating when a rating is requested", async () => {
    await agent
      .post("/media")
      .send({ title: "Unrated", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Rated", type: "book", status: "completed", rating: 1 });

    const res = await agent.get("/media?maxRating=5");

    expect(res.body).toMatchObject({
      items: [{ title: "Rated" }],
      totalItems: 1,
    });
  });

  it("returns an empty list when the user has no items of the type", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?type=game");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 0, totalPages: 0 });
  });

  it.each([
    ["type=Book", "type"],
    ["type=book&type=book", "type"],
    ["search=%20", "search"],
    ["search='", "search"],
    ["minRating=", "minRating"],
    ["maxRating=4.5", "maxRating"],
    ["minRating=5&maxRating=2", "minRating"],
  ])("rejects the filter %s", async (query, field) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty(`errors.${field}`);
  });

  it("rejects an unknown parameter and an invalid sort", async () => {
    const res = await agent.get("/media?sort=type&foo=1");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
    expect(res.body).toHaveProperty("errors.foo");
  });

  it.each([
    ["asc", ["Low", "High", "Unrated", "Planned"]],
    ["desc", ["High", "Low", "Unrated", "Planned"]],
  ])(
    "sorts by rating %s with unrated items last",
    async (order, expectedTitles) => {
      const items = [
        { title: "Planned" },
        { title: "Low", status: "completed", rating: 1 },
        { title: "Unrated", status: "completed" },
        { title: "High", status: "completed", rating: 5 },
      ];
      for (const item of items) {
        await agent.post("/media").send({ type: "book", ...item });
      }

      const res = await agent.get(`/media?sort=rating&order=${order}`);

      expect(res.body).toMatchObject({
        items: expectedTitles.map((title) => ({ title })),
      });
    },
  );

  it.each(["sort=createdAt&order=asc", "sort=title&order=desc"])(
    "lists the item added last first when values are equal: %s",
    async (query) => {
      const { id: userId } = await prisma.user.findFirstOrThrow();
      const createdAt = new Date("2026-01-01T12:00:00Z");
      for (const title of ["Dune", "dune"]) {
        await prisma.mediaItem.create({
          data: { title, type: "book", userId, createdAt },
        });
      }

      const res = await agent.get(`/media?${query}`);

      expect(res.body).toMatchObject({
        items: [{ title: "dune" }, { title: "Dune" }],
      });
    },
  );
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
