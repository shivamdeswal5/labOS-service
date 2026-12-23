export class RealtimeRoomBuilder {
  static lab(labId: string): string {
    return `lab:${labId}`;
  }

  /** Staff who may open reports. */
  static clinicalStaff(labId: string): string {
    return `lab:${labId}:clinical-staff`;
  }

  static phlebotomists(labId: string): string {
    return `lab:${labId}:phlebotomists`;
  }

  static user(userId: string): string {
    return `user:${userId}`;
  }
}
