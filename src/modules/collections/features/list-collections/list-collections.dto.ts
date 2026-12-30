import { IsEnum } from 'class-validator';
import { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';
import { VisitDayEnum } from '../../domain/collection/enums/visit-day.enum';

export class ListCollectionsDto extends SearchPageQueryDto {
  /** Not used while searching: a search looks through every day. */
  @IsEnum(VisitDayEnum)
  day: VisitDayEnum = VisitDayEnum.TODAY;
}
