import { Module } from '@nestjs/common';
import { ReferralsDatabaseModule } from './infrastructure/database/referrals-database.module';
import { DoctorFeatureModule } from './features/doctor/doctor-feature.module';
import { OutsourcedFeatureModule } from './features/outsourced/outsourced-feature.module';

@Module({
  imports: [
    ReferralsDatabaseModule,
    DoctorFeatureModule,
    OutsourcedFeatureModule,
  ],
  exports: [
    ReferralsDatabaseModule,
    DoctorFeatureModule,
    OutsourcedFeatureModule,
  ],
})
export class ReferralsModule {}
