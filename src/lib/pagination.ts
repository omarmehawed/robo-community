export const DEFAULT_PAGE_SIZE = 20;
export const MIN_PAGE_SIZE = 5;
export const MAX_PAGE_SIZE = 100;

export interface PaginationInput {
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface NormalizedPagination {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export interface PaginationMeta {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/**
 * Normalizes and clamps server-side pagination parameters:
 * - Default pageSize: 20
 * - Server-enforced bounds: [5, 100]
 * - Minimum page: 1
 */
export function normalizePagination(input?: PaginationInput): NormalizedPagination {
  const rawSize = Number.isFinite(input?.pageSize) ? Number(input?.pageSize) : DEFAULT_PAGE_SIZE;
  const pageSize = Math.min(Math.max(Math.trunc(rawSize), MIN_PAGE_SIZE), MAX_PAGE_SIZE);
  const rawPage = Number.isFinite(input?.page) ? Number(input?.page) : 1;
  const page = Math.max(Math.trunc(rawPage), 1);

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function buildPaginationMeta(
  totalCount: number,
  page: number,
  pageSize: number,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  return {
    totalCount,
    page,
    pageSize,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
