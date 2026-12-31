import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { globSync } from 'node:fs';
import { join, relative } from 'node:path';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { METADATA_KEYS } from 'src/modules/shared/constants/metadata.constants';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';

/**
 * The access policy of the whole API, written out as a table so it can be reviewed in one place.
 * The test reads the decorators on every controller and fails if an endpoint is missing from this table or differs
 * from it. Adding an endpoint therefore forces a decision about who may call it.
 *
 * Codes: O owner, P pathologist, T technician, F phlebotomist. `ANY` = any signed-in user, even before a lab
 * exists. `PUBLIC` = no sign-in. `SUPER_ADMIN` = LabOS staff only (SuperAdminGuard).
 */
const EXPECTED_ACCESS: Record<string, string> = {
  // Patient billing (the lab's own money)
  'POST /expenses': 'O', 'GET /expenses': 'O', 'GET /expenses/:id': 'O', 'PATCH /expenses/:id': 'O', 'DELETE /expenses/:id': 'O',
  'GET /billing/financial-summary': 'O', 'GET /billing/day-summary': 'O', 'GET /billing/cash-book': 'O,T', 'POST /billing/cash-counts': 'O,T', 'GET /billing/payments': 'O,T',
  'POST /invoices/:id/money-back': 'O,T',
  'POST /invoices': 'O,T', 'GET /invoices': 'O,T', 'GET /invoices/:id': 'O,T', 'POST /invoices/:id/payments': 'O,T',
  // Home collections
  'POST /collections': 'O,T', 'PATCH /collections/:id/assign': 'O,T', 'POST /collections/:id/cancel': 'O,T,F',
  'GET /collections': 'O,T,F', 'GET /collections/:id': 'O,T,F', 'PATCH /collections/:id/status': 'O,T,F',
  // Lab and staff
  'POST /labs': 'ANY', 'GET /labs/current': 'ANY', 'PUT /labs/current': 'O', 'GET /labs/me': 'ANY', 'PUT /labs/me': 'ANY',
  'GET /labs/members': 'O,T', 'POST /labs/members': 'O', 'POST /labs/members/:id/invite-link': 'O',
  'PATCH /labs/members/:id': 'O',
  // Patient notifications
  'GET /notifications': 'O,P,T', 'GET /notifications/:id': 'O,P,T', 'POST /notifications/send': 'O,P,T',
  'POST /notifications/:id/resend': 'O,P,T',
  // Test catalog
  'GET /panels': 'ANY', 'GET /panels/:id': 'ANY', 'GET /panels/packages/all': 'ANY', 'GET /panels/templates/all': 'ANY',
  'POST /panels': 'O,P', 'PUT /panels/:id': 'O,P', 'DELETE /panels/:id': 'O', 'POST /panels/packages': 'O',
  'POST /panels/templates/seed': 'O',
  // The lab's LabOS subscription
  'GET /billing/plans': 'PUBLIC', 'GET /billing/subscription': 'ANY', 'GET /billing/invoices': 'O', 'POST /billing/orders': 'O',
  'GET /billing/subscriptions/preview-transition': 'O', 'POST /billing/subscriptions/schedule-downgrade': 'O',
  'DELETE /billing/subscriptions/cancel-downgrade': 'O', 'POST /billing/payments/offline-utr': 'O',
  'POST /billing/payments/simulate-capture': 'O', 'POST /billing/webhooks/razorpay': 'PUBLIC',
  'POST /billing/reconcile': 'SUPER_ADMIN',
  // LabOS staff (admin panel)
  'GET /billing/admin/tenants': 'SUPER_ADMIN', 'POST /billing/admin/tenants': 'SUPER_ADMIN',
  'POST /billing/admin/tenants/:id/extend-trial': 'SUPER_ADMIN', 'POST /billing/admin/tenants/:id/impersonate': 'SUPER_ADMIN',
  'POST /billing/admin/tenants/:id/owner-link': 'SUPER_ADMIN',
  'POST /billing/admin/tenants/:id/purge-test-data': 'SUPER_ADMIN', 'PATCH /billing/admin/tenants/:id/status': 'SUPER_ADMIN',
  'GET /billing/admin/tenants/:id/history': 'SUPER_ADMIN', 'POST /billing/admin/payments/:id/refuse': 'SUPER_ADMIN',
  'GET /billing/admin/payments': 'SUPER_ADMIN', 'GET /billing/admin/plans': 'SUPER_ADMIN',
  'PATCH /billing/admin/plans/:id': 'SUPER_ADMIN', 'POST /billing/admin/manual-activation': 'SUPER_ADMIN',
  // Referring doctors, send-outs
  'GET /referrals/doctors': 'O,P,T', 'GET /referrals/doctors/:id': 'O,P,T', 'POST /referrals/doctors': 'O,T',
  'PATCH /referrals/doctors/:id': 'O,T', 'DELETE /referrals/doctors/:id': 'O',
  'GET /referrals/outsourced': 'O,P,T', 'POST /referrals/outsourced': 'O,T', 'PATCH /referrals/outsourced/:id/status': 'O,P,T',
  // Patients and reports (clinical core)
  'GET /patients': 'O,P,T', 'GET /patients/:id': 'O,P,T', 'GET /patients/:id/reports': 'O,P,T', 'POST /patients': 'O,T', 'PATCH /patients/:id': 'O,T',
  'GET /reports': 'O,P,T', 'GET /reports/:id': 'O,P,T', 'GET /reports/:id/pdf': 'O,P,T',
  'POST /reports': 'O,T', 'PUT /reports/:id/results': 'O,P,T', 'DELETE /reports/:id': 'O',
  'POST /reports/:id/finalize': 'O,P', 'POST /reports/:id/amend': 'O,P', 'POST /reports/:id/ai-impression': 'O,P',
  'POST /reports/:id/renew-share-link': 'O,P,T', 'POST /reports/:id/doctor-told': 'O,P,T', 'POST /notifications/whatsapp-opened': 'O,P,T',
  'GET /reports/share/:token': 'PUBLIC', 'GET /reports/share/:token/pdf': 'PUBLIC', 'GET /reports/share/:token/ai-summary': 'PUBLIC',
  // Operations
  'POST /monitoring/faults': 'PUBLIC', 'GET /monitoring/admin/faults': 'SUPER_ADMIN',
  'POST /monitoring/admin/faults/:id/resolve': 'SUPER_ADMIN',
  'POST /website/inquiries': 'PUBLIC', 'GET /website/admin/inquiries': 'SUPER_ADMIN',
  'POST /website/admin/inquiries/:id/answered': 'SUPER_ADMIN',
  'GET /health': 'PUBLIC',
};

const ROLE_CODES: Record<RoleEnum, string> = {
  [RoleEnum.OWNER]: 'O',
  [RoleEnum.PATHOLOGIST]: 'P',
  [RoleEnum.TECHNICIAN]: 'T',
  [RoleEnum.PHLEBOTOMIST]: 'F',
};

const CODE_ORDER = ['O', 'P', 'T', 'F'];

type Constructor = abstract new (...args: never[]) => unknown;

function joinPaths(...parts: (string | undefined)[]): string {
  const joined = parts.filter((part) => part && part !== '/').map((part) => part!.replace(/^\/|\/$/g, '')).join('/');
  return `/${joined}`;
}

function describeAccess(controller: Constructor, handler: object): string {
  const guards: unknown[] = [
    ...(Reflect.getMetadata(GUARDS_METADATA, controller) ?? []),
    ...(Reflect.getMetadata(GUARDS_METADATA, handler) ?? []),
  ];
  if (guards.includes(SuperAdminGuard)) return 'SUPER_ADMIN';
  const isPublic = Reflect.getMetadata(METADATA_KEYS.IS_PUBLIC, handler) ?? Reflect.getMetadata(METADATA_KEYS.IS_PUBLIC, controller);
  if (isPublic) return 'PUBLIC';
  const roles: RoleEnum[] | undefined =
    Reflect.getMetadata(METADATA_KEYS.ROLES, handler) ?? Reflect.getMetadata(METADATA_KEYS.ROLES, controller);
  if (!roles || roles.length === 0) return 'ANY';
  return CODE_ORDER.filter((code) => roles.some((role) => ROLE_CODES[role] === code)).join(',');
}

async function readActualAccess(): Promise<Record<string, string>> {
  const modulesDir = join(__dirname, '../../src/modules');
  const access: Record<string, string> = {};
  for (const file of globSync('**/*.controller.ts', { cwd: modulesDir })) {
    const exports = (await import(join(modulesDir, file))) as Record<string, unknown>;
    for (const controller of Object.values(exports)) {
      if (typeof controller !== 'function') continue;
      const controllerPath: string | undefined = Reflect.getMetadata(PATH_METADATA, controller);
      if (controllerPath === undefined) continue;
      const prototype = (controller as { prototype: Record<string, unknown> }).prototype;
      for (const name of Object.getOwnPropertyNames(prototype)) {
        const handler = prototype[name];
        if (typeof handler !== 'function' || name === 'constructor') continue;
        const method: RequestMethod | undefined = Reflect.getMetadata(METHOD_METADATA, handler);
        if (method === undefined) continue;
        const route = `${RequestMethod[method]} ${joinPaths(controllerPath, Reflect.getMetadata(PATH_METADATA, handler))}`;
        if (access[route]) throw new Error(`Duplicate route ${route} (${relative(modulesDir, file)})`);
        access[route] = describeAccess(controller as Constructor, handler);
      }
    }
  }
  return access;
}

describe('Endpoint access policy', () => {
  it('every endpoint has exactly the access written in EXPECTED_ACCESS', async () => {
    const actual = await readActualAccess();

    expect(Object.keys(actual).sort()).toEqual(Object.keys(EXPECTED_ACCESS).sort());
    expect(actual).toEqual(EXPECTED_ACCESS);
    // Loads the whole AppModule, which can pass the default 5 s on a busy machine.
  }, 30_000);

  it('only pathologists and owners may sign off reports', () => {
    expect(EXPECTED_ACCESS['POST /reports/:id/finalize']).toBe('O,P');
    expect(EXPECTED_ACCESS['POST /reports/:id/amend']).toBe('O,P');
  });
});
