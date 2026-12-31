import { Module } from '@nestjs/common';
import { WebsiteDatabaseModule } from '../../infrastructure/database/website-database.module';
import { SendInquiryController } from './send-inquiry.controller';

@Module({ imports: [WebsiteDatabaseModule], controllers: [SendInquiryController] })
export class SendInquiryModule {}
