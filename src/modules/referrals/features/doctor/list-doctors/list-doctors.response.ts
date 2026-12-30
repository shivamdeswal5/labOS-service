import type { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
import type { DoctorActivity } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';

/** `activity` is missing for a doctor who never sent a patient. */
export function toDoctorListItem(doctor: ReferringDoctor, activity: DoctorActivity | undefined, patientToPhoneAbout: string | undefined) {
  const { id, name, clinic, phone, email, notes } = doctor;
  return {
    id,
    name,
    clinic,
    phone,
    email,
    notes,
    patientsThisMonth: activity?.patientsThisMonth ?? 0,
    patientsLastMonth: activity?.patientsLastMonth ?? 0,
    lastPatientAt: activity?.lastPatientAt ?? null,
    waitingReportCount: activity?.waitingReportCount ?? 0,
    timedReportCount: activity?.timedReportCount ?? 0,
    onTimeReportCount: activity?.onTimeReportCount ?? 0,
    /** Set while the doctor was not yet told about a critical result. */
    patientToPhoneAbout: patientToPhoneAbout ?? null,
  };
}

export type DoctorListItem = ReturnType<typeof toDoctorListItem>;
