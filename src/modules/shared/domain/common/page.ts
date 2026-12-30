export interface PageRequest {
  /** Counted from 1. */
  page: number;
  limit: number;
}

/** One page of a list, and how many there are in all. */
export interface Page<T> {
  data: T[];
  total: number;
}

/** Rows to skip. A page past the end becomes the last one: the list may have got shorter since the link was made. */
export function offsetOf({ page, limit }: PageRequest, total: number): number {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  return (Math.min(page, lastPage) - 1) * limit;
}
