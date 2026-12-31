export enum SamplesPerDayEnum {
  UP_TO_20 = 'UP_TO_20',
  FROM_20_TO_50 = 'FROM_20_TO_50',
  FROM_50_TO_100 = 'FROM_50_TO_100',
  OVER_100 = 'OVER_100',
}

export const SamplesPerDayEnumMapper: Record<SamplesPerDayEnum, number> = {
  [SamplesPerDayEnum.UP_TO_20]: 0,
  [SamplesPerDayEnum.FROM_20_TO_50]: 1,
  [SamplesPerDayEnum.FROM_50_TO_100]: 2,
  [SamplesPerDayEnum.OVER_100]: 3,
};
