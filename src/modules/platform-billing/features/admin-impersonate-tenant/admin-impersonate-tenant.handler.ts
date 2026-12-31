import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getRequiredConfig } from 'src/modules/shared/config/required-config';
import {
  ILabRepository,
  LAB_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { ExternalServiceUnavailableException } from 'src/modules/shared/domain/exceptions/external-service-unavailable.exception';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { AdminImpersonateTenantCommand } from './admin-impersonate-tenant.command';

export interface AdminImpersonateResult {
  success: boolean;
  labId: string;
  labName: string;
  ownerEmail: string;
  magicLink: string;
}

@Injectable()
export class AdminImpersonateTenantHandler {
  constructor(
    private readonly configService: ConfigService,
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepo: ILabRepository,
    private readonly supabaseService: SupabaseService,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN)
    private readonly adminActions: IAdminActionRepository,
  ) {}

  async execute(command: AdminImpersonateTenantCommand): Promise<AdminImpersonateResult> {
    const { labId, adminEmail } = command;
    const lab = await this.labRepo.findById(labId);

    if (!lab) throw new EntityNotFoundException('Lab', labId);

    // Only the owner: another staff member's account would leave our work under that person's name.
    const owner = lab.profiles?.find((profile) => profile.role === RoleEnum.OWNER);
    if (!owner) throw new EntityConflictException('This lab has no owner account, so it cannot be opened as the owner.');

    const { data, error } = await this.supabaseService.getClient().auth.admin.getUserById(owner.id);
    if (error) throw new ExternalServiceUnavailableException('Account service');
    const ownerEmail = data.user.email;
    if (!ownerEmail) throw new EntityConflictException('The owner of this lab has no email address to sign in with.');

    // Generate secure single-use support login link
    const linkResult = await this.supabaseService
      .getClient()
      .auth.admin.generateLink({
        type: 'magiclink',
        email: ownerEmail,
      });

    if (linkResult.error) throw new ExternalServiceUnavailableException('Account service');

    const appBaseUrl = getRequiredConfig(this.configService, 'APP_PUBLIC_URL');
    const hashedToken = linkResult.data.properties.hashed_token;
    const magicLink = `${appBaseUrl}/auth/callback?token_hash=${hashedToken}&type=magiclink&support=true&lab_name=${encodeURIComponent(lab.name)}`;

    // Before the link is given out: without this line nobody could tell who opened the lab.
    await this.adminActions.record({ action: AdminActionEnum.OPENED_AS_OWNER, labId, adminEmail });

    return {
      success: true,
      labId: lab.id,
      labName: lab.name,
      ownerEmail,
      magicLink,
    };
  }
}
