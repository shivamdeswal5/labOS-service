import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';

/** A request that passed `SuperAdminGuard`: it always has the email that is on the allowlist. */
export interface AdminRequest {
  user: { email: string };
}

/**
 * Pathiq staff only (admin panel, cross-lab operations). Access is granted solely by the SUPER_ADMIN_EMAILS
 * allowlist; with an empty allowlist nobody is a super admin (fail closed). Lab roles never grant it.
 */
@Injectable()
export class SuperAdminGuard implements CanActivate {
  private readonly logger = new Logger(SuperAdminGuard.name);
  private readonly superAdminEmails: ReadonlySet<string>;

  constructor(configService: ConfigService) {
    this.superAdminEmails = new Set(
      (configService.get<string>('SUPER_ADMIN_EMAILS') ?? '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0),
    );
  }

  canActivate(context: ExecutionContext): boolean {
    const user: AuthenticatedUser | undefined = context.switchToHttp().getRequest().user;
    const email = user?.email?.trim().toLowerCase();

    if (email && this.superAdminEmails.has(email)) {
      return true;
    }

    this.logger.warn(`Super admin access refused for ${email ?? 'an unauthenticated request'}`);
    throw new ForbiddenException('Super Admin privilege required to access this resource');
  }
}
