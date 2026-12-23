export enum NotificationStatusEnum {
  PENDING = 'PENDING',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  READ = 'READ',
  /** Staff opened WhatsApp with the message ready. Whether they pressed send is unknown. */
  OPENED_IN_WHATSAPP = 'OPENED_IN_WHATSAPP',
}

export const NotificationStatusEnumMapper: Record<NotificationStatusEnum, number> = {
  [NotificationStatusEnum.PENDING]: 0,
  [NotificationStatusEnum.SENT]: 1,
  [NotificationStatusEnum.DELIVERED]: 2,
  [NotificationStatusEnum.FAILED]: 3,
  [NotificationStatusEnum.READ]: 4,
  [NotificationStatusEnum.OPENED_IN_WHATSAPP]: 5,
};
