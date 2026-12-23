import { ValidateBy, type ValidationOptions } from 'class-validator';
import { labDate } from '../domain/lab-day';

/** For a date without a time, such as a date of birth. "Today" is the lab's day, not the server's. */
export const IsNotInFuture = (options?: ValidationOptions): PropertyDecorator =>
  ValidateBy(
    {
      name: 'isNotInFuture',
      validator: {
        validate: (value: unknown) => typeof value === 'string' && value.slice(0, 10) <= labDate(new Date()),
        defaultMessage: () => '$property cannot be in the future',
      },
    },
    options,
  );
