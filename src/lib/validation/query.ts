import { z } from "zod";
import { ValidationError } from "@/lib/errors";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  totalItems: number,
): PaginationMeta {
  return {
    page,
    pageSize,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
  };
}

export type SortDirection = "asc" | "desc";

export interface ParsedSort<TField extends string> {
  field: TField;
  direction: SortDirection;
}

/**
 * Creates a Zod schema for a `sort` query param of the form `field:asc` or `field:desc`,
 * restricted strictly to an explicit allow-list of field names.
 */
export function createSortSchema<const TFields extends readonly [string, ...string[]]>(
  allowedFields: TFields,
) {
  type AllowedField = TFields[number];
  const fieldSet = new Set<string>(allowedFields);

  return z
    .string()
    .trim()
    .refine(
      (value) => {
        const parts = value.split(":");
        if (parts.length !== 2) return false;
        const [field, dir] = parts;
        return field !== undefined && fieldSet.has(field) && (dir === "asc" || dir === "desc");
      },
      {
        message: `Sort must be in the format <field>:<asc|desc> where field is one of: ${allowedFields.join(", ")}`,
      },
    )
    .transform((value): ParsedSort<AllowedField> => {
      const [field, direction] = value.split(":") as [AllowedField, SortDirection];
      return { field, direction };
    });
}

export function parseSearchParams<TSchema extends z.ZodType>(
  searchParams: URLSearchParams,
  schema: TSchema,
): z.infer<TSchema> {
  const raw: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    raw[key] = value;
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError("Invalid query parameters.", {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  return parsed.data;
}
