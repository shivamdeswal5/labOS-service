import { ValidateBy, type ValidationArguments } from 'class-validator';
import { type AgeRange, findAgeRangeProblem } from 'src/modules/panels/domain/panel/value-objects/age-range';

const isAgeLimit = (limit: unknown) => limit === undefined || limit === null || typeof (limit as { value?: unknown }).value === 'number';

/** Broken items are reported by their own field rules; this one looks at the list as a whole. */
const problemOf = (value: unknown): string | null => {
  if (!Array.isArray(value) || !value.every((item) => item && isAgeLimit(item.from) && isAgeLimit(item.to))) return null;
  return findAgeRangeProblem(value as AgeRange[]);
};

/** Refuses overlapping ages and impossible limits, and says which range is wrong. */
export const AreAgeRangesValid = (): PropertyDecorator =>
  ValidateBy({
    name: 'areAgeRangesValid',
    validator: {
      validate: (value: unknown) => problemOf(value) === null,
      defaultMessage: (args?: ValidationArguments) => problemOf(args?.value) ?? 'The ranges by age are not valid',
    },
  });
