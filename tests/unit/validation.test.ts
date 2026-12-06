import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import {
  buildPaginationMeta,
  createSortSchema,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  paginationSchema,
  parseSearchParams,
} from "@/lib/validation";

describe("Validation utilities", () => {
  it("applies pagination defaults and enforces maximum page size", () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
    expect(paginationSchema.safeParse({ pageSize: MAX_PAGE_SIZE + 1 }).success).toBe(false);
    expect(buildPaginationMeta(2, 20, 45)).toEqual({
      page: 2,
      pageSize: 20,
      totalItems: 45,
      totalPages: 3,
    });
  });

  it("restricts sort fields to an explicit allow-list", () => {
    const sortSchema = createSortSchema(["createdAt", "name"]);
    expect(sortSchema.parse("createdAt:desc")).toEqual({
      field: "createdAt",
      direction: "desc",
    });
    expect(sortSchema.safeParse("passwordHash:asc").success).toBe(false);
    expect(sortSchema.safeParse("createdAt:sideways").success).toBe(false);
  });

  it("parses URLSearchParams and throws ValidationError on invalid input", () => {
    const params = new URLSearchParams("page=3&pageSize=10");
    expect(parseSearchParams(params, paginationSchema)).toEqual({ page: 3, pageSize: 10 });

    const invalid = new URLSearchParams("page=0");
    expect(() => parseSearchParams(invalid, paginationSchema)).toThrow(ValidationError);
  });
});
