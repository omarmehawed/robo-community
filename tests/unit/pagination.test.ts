import { describe, expect, it } from "vitest";
import {
  buildPaginationMeta,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  normalizePagination,
} from "@/lib/pagination";

describe("Server-side pagination utility", () => {
  it("applies default page size of 20 and clamps bounds to [5, 100]", () => {
    expect(normalizePagination()).toEqual({
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      skip: 0,
      take: DEFAULT_PAGE_SIZE,
    });

    expect(normalizePagination({ page: 3, pageSize: 500 })).toEqual({
      page: 3,
      pageSize: MAX_PAGE_SIZE,
      skip: 200,
      take: MAX_PAGE_SIZE,
    });

    expect(normalizePagination({ page: -4, pageSize: 1 })).toEqual({
      page: 1,
      pageSize: MIN_PAGE_SIZE,
      skip: 0,
      take: MIN_PAGE_SIZE,
    });
  });

  it("computes accurate totalPages and navigation flags", () => {
    expect(buildPaginationMeta(0, 1, 20)).toEqual({
      totalCount: 0,
      page: 1,
      pageSize: 20,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });

    expect(buildPaginationMeta(45, 2, 20)).toEqual({
      totalCount: 45,
      page: 2,
      pageSize: 20,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });
});
