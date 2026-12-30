import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { offsetOf, type Page, type PageRequest } from 'src/modules/shared/domain/common/page';

/** One page of entities. Give the order as entity fields ("invoice.createdAt"), so joined rows are not counted as rows. */
export async function fetchPage<T extends ObjectLiteral>(query: SelectQueryBuilder<T>, request: PageRequest): Promise<Page<T>> {
  const total = await query.getCount();
  if (total === 0) return { data: [], total };
  return { data: await query.skip(offsetOf(request, total)).take(request.limit).getMany(), total };
}

/** The pattern for ILIKE that finds the typed text anywhere, reading % and _ as plain characters. */
export const containing = (text: string): string => `%${text.trim().replace(/[\\%_]/g, '\\$&')}%`;
