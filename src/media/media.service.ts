import createError from "http-errors";
import { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";
import { compareTitles } from "./compare-titles.ts";
import { applyCompletionRule } from "./completion-rule.ts";
import type {
  CreateMediaInput,
  ListMediaQuery,
  MediaSort,
  SortOrder,
  UpdateMediaInput,
} from "./media.schema.ts";

const MEDIA_NOT_FOUND = "Media item not found";

const mediaSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  rating: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MediaItemSelect;

export type MediaItem = Prisma.MediaItemGetPayload<{
  select: typeof mediaSelect;
}>;

type MediaPage = {
  items: MediaItem[];
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

const newestFirst = [
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.MediaItemOrderByWithRelationInput[];

function listOrderBy(
  sort: Exclude<MediaSort, "title">,
  order: SortOrder,
): Prisma.MediaItemOrderByWithRelationInput[] {
  if (sort === "createdAt") {
    return [{ createdAt: order }, { id: "desc" }];
  }
  return [{ [sort]: { sort: order, nulls: "last" } }, ...newestFirst];
}

// SQLite cannot sort by the Ukrainian alphabet, so the whole list is sorted
// here before it is split into pages.
async function listByTitle(
  where: Prisma.MediaItemWhereInput,
  order: SortOrder,
): Promise<MediaItem[]> {
  const items = await prisma.mediaItem.findMany({
    where,
    select: mediaSelect,
    orderBy: newestFirst,
  });
  // The sort is stable: items with the same title stay newest first.
  const direction = order === "asc" ? 1 : -1;
  return items.sort((a, b) => direction * compareTitles(a.title, b.title));
}

export async function list(
  userId: number,
  { status, sort, order, page, perPage }: ListMediaQuery,
): Promise<MediaPage> {
  const where = { userId, status };
  const skip = (page - 1) * perPage;
  let items: MediaItem[];
  let totalItems: number;
  if (sort === "title") {
    const allItems = await listByTitle(where, order);
    items = allItems.slice(skip, skip + perPage);
    totalItems = allItems.length;
  } else {
    [items, totalItems] = await Promise.all([
      prisma.mediaItem.findMany({
        where,
        select: mediaSelect,
        orderBy: listOrderBy(sort, order),
        skip,
        take: perPage,
      }),
      prisma.mediaItem.count({ where }),
    ]);
  }
  return {
    items,
    page,
    perPage,
    totalItems,
    totalPages: Math.ceil(totalItems / perPage),
  };
}

export async function getById(userId: number, id: number): Promise<MediaItem> {
  const item = await prisma.mediaItem.findFirst({
    where: { id, userId },
    select: mediaSelect,
  });
  if (item === null) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
  return item;
}

export async function create(
  userId: number,
  input: CreateMediaInput,
): Promise<MediaItem> {
  const now = new Date();
  const state = applyCompletionRule(null, input, now);
  return prisma.mediaItem.create({
    data: {
      title: input.title,
      type: input.type,
      ...state,
      userId,
      createdAt: now,
    },
    select: mediaSelect,
  });
}

export async function update(
  userId: number,
  id: number,
  input: UpdateMediaInput,
): Promise<MediaItem> {
  const current = await getById(userId, id);
  const state = applyCompletionRule(current, input, new Date());
  try {
    return await prisma.mediaItem.update({
      where: { id, userId },
      data: { title: input.title, type: input.type, ...state },
      select: mediaSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createError(404, MEDIA_NOT_FOUND);
    }
    throw error;
  }
}

export async function remove(userId: number, id: number): Promise<void> {
  const { count } = await prisma.mediaItem.deleteMany({
    where: { id, userId },
  });
  if (count === 0) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
}
