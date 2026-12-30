import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StaffEmailAlreadyRegisteredException } from 'src/modules/labs/domain/profile/exceptions/staff-email-already-registered.exception';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { getRequiredConfig } from 'src/modules/shared/config/required-config';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';

/** Where a staff member lands after opening their link: they choose a password, then use the app. */
export const SET_PASSWORD_PATH = '/auth/set-password';

/** Supabase has no "forever": 100 years. */
const BANNED_FOR_GOOD = '876000h';

export interface InvitedStaffAccount {
  userId: string;
  inviteLink: string;
  /**
   * Supabase re-issues an invite for an email that was invited before but never confirmed, returning the existing
   * account. Callers must check that account is not already someone's profile, and must never delete one that has
   * been used.
   */
  hasEverSignedIn: boolean;
}

/**
 * Creates and manages staff sign-in accounts in Supabase Auth.
 *
 * Invites are links the lab owner shares (for example on WhatsApp), not emails: Supabase's built-in mailer only
 * delivers to the project's own team, so email invites need a custom SMTP provider first. A link is single use and
 * expires after the Supabase "Email OTP expiration" setting (1 hour by default); the owner can create a new one.
 */
@Injectable()
export class StaffAccountService {
  private readonly logger = new Logger(StaffAccountService.name);

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) {}

  async createInvitedAccount(email: string): Promise<InvitedStaffAccount> {
    const { data, error } = await this.supabaseService.getClient().auth.admin.generateLink({ type: 'invite', email });

    if (error) {
      if (error.code === 'email_exists' || /already been registered/i.test(error.message)) {
        throw new StaffEmailAlreadyRegisteredException();
      }
      this.logger.error(`Supabase could not create an invited account: ${error.message}`);
      throw new ExternalServiceUnavailableException('Account service');
    }

    return {
      userId: data.user.id,
      inviteLink: this.buildLink(data.properties.hashed_token, 'invite'),
      hasEverSignedIn: Boolean(data.user.last_sign_in_at),
    };
  }

  /** A fresh single-use sign-in link for an existing staff account (the first link expired or was lost). */
  async createSignInLink(userId: string): Promise<string> {
    const client = this.supabaseService.getClient();
    const { data: found, error: lookupError } = await client.auth.admin.getUserById(userId);
    const email = found?.user?.email;
    if (lookupError || !email) {
      throw new EntityNotFoundException('Staff account', userId);
    }

    const { data, error } = await client.auth.admin.generateLink({ type: 'magiclink', email });
    if (error) {
      this.logger.error(`Supabase could not create a sign-in link: ${error.message}`);
      throw new ExternalServiceUnavailableException('Account service');
    }
    return this.buildLink(data.properties.hashed_token, 'magiclink');
  }

  /**
   * Stops or allows signing in with this account. When stopping fails it is only logged: the API refuses a
   * removed person anyway, because the auth guard reads their profile on every request.
   */
  async setSignInAllowed(userId: string, isAllowed: boolean): Promise<void> {
    const { error } = await this.supabaseService
      .getClient()
      .auth.admin.updateUserById(userId, { ban_duration: isAllowed ? 'none' : BANNED_FOR_GOOD });
    if (error) {
      this.logger.error(`Supabase could not change sign-in for ${userId}: ${error.message}`);
      if (isAllowed) throw new ExternalServiceUnavailableException('Account service');
    }
  }

  /** Removes an account created moments ago, when saving its profile failed. Never hides the original error. */
  async deleteAccount(userId: string): Promise<void> {
    const { error } = await this.supabaseService.getClient().auth.admin.deleteUser(userId);
    if (error) {
      this.logger.error(`Could not delete orphaned staff account ${userId}: ${error.message}`);
    }
  }

  private buildLink(hashedToken: string, type: 'invite' | 'magiclink'): string {
    const url = new URL('/auth/callback', getRequiredConfig(this.configService, 'APP_PUBLIC_URL'));
    url.searchParams.set('token_hash', hashedToken);
    url.searchParams.set('type', type);
    url.searchParams.set('next', SET_PASSWORD_PATH);
    return url.toString();
  }
}
