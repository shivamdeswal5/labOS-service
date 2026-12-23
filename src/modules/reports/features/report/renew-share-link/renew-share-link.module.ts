import { Module } from '@nestjs/common';
import { ReportsDatabaseModule } from 'src/modules/reports/infrastructure/database/reports-database.module';
import { RenewShareLinkController } from './renew-share-link.controller';
import { RenewShareLinkHandler } from './renew-share-link.handler';

@Module({
  imports: [ReportsDatabaseModule],
  controllers: [RenewShareLinkController],
  providers: [RenewShareLinkHandler],
})
export class RenewShareLinkModule {}
