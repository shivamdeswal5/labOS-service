import { Inject, Injectable } from '@nestjs/common';
import {
  IDoctorRepository,
  DOCTOR_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import { IReportRepository, REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { ListDoctorsQuery } from './list-doctors.query';
import { type DoctorListItem, toDoctorListItem } from './list-doctors.response';

@Injectable()
export class ListDoctorsHandler {
  constructor(
    @Inject(DOCTOR_REPOSITORY_TOKEN)
    private readonly doctorRepository: IDoctorRepository,
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
  ) {}

  /** Every doctor with what they sent, so the lab sees whom to phone and who stopped sending. */
  async execute({ labId, search }: ListDoctorsQuery): Promise<DoctorListItem[]> {
    const [doctors, activities, toPhone] = await Promise.all([
      this.doctorRepository.findByLabId(labId, search),
      this.reportRepository.summarizeByDoctor(labId, new Date()),
      this.reportRepository.findDoctorsToPhone(labId),
    ]);

    return doctors.map((doctor) =>
      toDoctorListItem(
        doctor,
        activities.find(({ doctorId }) => doctorId === doctor.id),
        toPhone.find(({ refByDoctorId }) => refByDoctorId === doctor.id)?.printedPatient().name,
      ),
    );
  }
}
