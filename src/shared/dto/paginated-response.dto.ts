export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class PaginatedResponseDto<T> {
  items: T[];
  pagination: PaginationMeta;

  constructor(items: T[], page: number, limit: number, total: number) {
    this.items = items;
    this.pagination = {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  static empty<T>(page: number, limit: number): PaginatedResponseDto<T> {
    return new PaginatedResponseDto<T>([], page, limit, 0);
  }
}
