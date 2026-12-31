import { Module } from '@nestjs/common';
import { WebsiteDatabaseModule } from '../../infrastructure/database/website-database.module';
import { AdminAnswerInquiryController } from './admin-answer-inquiry.controller';

@Module({ imports: [WebsiteDatabaseModule], controllers: [AdminAnswerInquiryController] })
export class AdminAnswerInquiryModule {}
