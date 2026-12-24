/** Where the code broke. */
export enum FaultSourceEnum {
  API = 'API',
  LAB_APP = 'LAB_APP',
}

export const FaultSourceEnumMapper: Record<FaultSourceEnum, number> = {
  [FaultSourceEnum.API]: 0,
  [FaultSourceEnum.LAB_APP]: 1,
};
