export enum NormalRangeTypeEnum {
  NUMERIC = 'numeric',
  TEXT = 'text',
  GENDER_SPECIFIC = 'gender_specific',
  /** A list of ranges by age and sex. A report always holds the one that fits its patient (see `rangeForPatient`). */
  BY_AGE = 'by_age',
}
