import { z } from "zod";
import { MediaStatus, MediaType } from "../../generated/prisma/enums.ts";
import { toSearchText } from "./title-search.ts";

export const mediaTypeSchema = z.enum(MediaType);
export const mediaStatusSchema = z.enum(MediaStatus);

const titleSchema = z.string().trim().min(1).max(100);

export const ratingSchema = z.number().int().min(1).max(5);

export const createMediaSchema = z.strictObject({
  title: titleSchema,
  type: mediaTypeSchema,
  status: mediaStatusSchema.default("planned"),
  rating: ratingSchema.optional(),
});

export const updateMediaSchema = z
  .strictObject({
    title: titleSchema.optional(),
    type: mediaTypeSchema.optional(),
    status: mediaStatusSchema.optional(),
    rating: ratingSchema.optional(),
  })
  .refine((changes) => Object.keys(changes).length > 0, {
    error: "At least one field is required",
    // Skip when the body already has other errors, such as unknown fields.
    when: (payload) => payload.issues.length === 0,
  });

const searchSchema = titleSchema.refine((text) => toSearchText(text) !== "", {
  error: "Must have a character other than an apostrophe",
  // Skip when the text is already too short or too long.
  when: (payload) => payload.issues.length === 0,
});

const ratingQuerySchema = z.coerce.number().pipe(ratingSchema);

const mediaSortSchema = z.enum(["rating", "completedAt", "createdAt", "title"]);
const sortOrderSchema = z.enum(["asc", "desc"]);

export const listMediaQuerySchema = z
  .strictObject({
    type: mediaTypeSchema.optional(),
    status: mediaStatusSchema.optional(),
    search: searchSchema.optional(),
    minRating: ratingQuerySchema.optional(),
    maxRating: ratingQuerySchema.optional(),
    sort: mediaSortSchema.default("createdAt"),
    order: sortOrderSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    ({ minRating, maxRating }) =>
      minRating === undefined ||
      maxRating === undefined ||
      minRating <= maxRating,
    {
      path: ["minRating"],
      error: "Must not be greater than maxRating",
      // Skip when the query already has other errors.
      when: (payload) => payload.issues.length === 0,
    },
  )
  .transform((query) => ({
    ...query,
    order: query.order ?? (query.sort === "title" ? "asc" : "desc"),
  }));

export const mediaIdParamsSchema = z.object({
  id: z.coerce.number().int().min(1).max(2147483647),
});

export type MediaStatusValue = z.infer<typeof mediaStatusSchema>;
export type CreateMediaInput = z.infer<typeof createMediaSchema>;
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
export type MediaIdParams = z.infer<typeof mediaIdParamsSchema>;
