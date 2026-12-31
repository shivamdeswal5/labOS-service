import { Module } from '@nestjs/common';
import { WebsiteDatabaseModule } from '../../infrastructure/database/website-database.module';
import { AdminListInquiriesController } from './admin-list-inquiries.controller';

@Module({ imports: [WebsiteDatabaseModule], controllers: [AdminListInquiriesController] })
export class AdminListInquiriesModule {}
