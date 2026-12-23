import { RoleEnum } from './enums/role.enum';

/**
 * Who in a lab may call which endpoints, by job. Used with `@Roles(...GROUP)` on controllers.
 * An endpoint without `@Roles` is open to any signed-in user (needed before a lab or profile exists, e.g. POST /labs).
 * Signing reports also requires a medical council registration number: see Profile.canSignReports().
 */
export const LAB_OWNER = [RoleEnum.OWNER];

/** Registration, invoices, payments, dispatching collections and send-outs. */
export const FRONT_DESK_STAFF = [RoleEnum.OWNER, RoleEnum.TECHNICIAN];

/** Everyone who works with patients' reports. Excludes phlebotomists. */
export const CLINICAL_STAFF = [RoleEnum.OWNER, RoleEnum.PATHOLOGIST, RoleEnum.TECHNICIAN];

/** May finalize and amend reports, subject to Profile.canSignReports(). */
export const REPORT_SIGNATORY_ROLES = [RoleEnum.OWNER, RoleEnum.PATHOLOGIST];

/** May change test panels, parameters and reference ranges. */
export const TEST_CATALOG_EDITORS = [RoleEnum.OWNER, RoleEnum.PATHOLOGIST];

/** Home sample collection: booking and dispatch by the front desk, status updates by the phlebotomist. */
export const HOME_COLLECTION_STAFF = [RoleEnum.OWNER, RoleEnum.TECHNICIAN, RoleEnum.PHLEBOTOMIST];
