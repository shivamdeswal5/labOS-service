import { Module } from '@nestjs/common';
import { GetProfileModule } from './get-profile/get-profile.module';
import { UpdateProfileModule } from './update-profile/update-profile.module';
import { AddMemberModule } from './add-member/add-member.module';
import { ListMembersModule } from './list-members/list-members.module';
import { CreateInviteLinkModule } from './create-invite-link/create-invite-link.module';
import { UpdateMemberModule } from './update-member/update-member.module';

@Module({
  imports: [GetProfileModule, UpdateProfileModule, AddMemberModule, ListMembersModule, CreateInviteLinkModule, UpdateMemberModule],
  exports: [GetProfileModule, UpdateProfileModule, AddMemberModule, ListMembersModule],
})
export class ProfileFeatureModule {}
