import { Module } from '@nestjs/common';
import { GetProfileModule } from './get-profile/get-profile.module';
import { UpdateProfileModule } from './update-profile/update-profile.module';
import { AddMemberModule } from './add-member/add-member.module';
import { ListMembersModule } from './list-members/list-members.module';
import { CreateInviteLinkModule } from './create-invite-link/create-invite-link.module';
import { UpdateMemberRegistrationModule } from './update-member-registration/update-member-registration.module';

@Module({
  imports: [GetProfileModule, UpdateProfileModule, AddMemberModule, ListMembersModule, CreateInviteLinkModule, UpdateMemberRegistrationModule],
  exports: [GetProfileModule, UpdateProfileModule, AddMemberModule, ListMembersModule],
})
export class ProfileFeatureModule {}
