import { Module } from '@nestjs/common';
import { AdminAnswerInquiryModule } from './features/admin-answer-inquiry/admin-answer-inquiry.module';
import { AdminListInquiriesModule } from './features/admin-list-inquiries/admin-list-inquiries.module';
import { SendInquiryModule } from './features/send-inquiry/send-inquiry.module';

@Module({ imports: [SendInquiryModule, AdminListInquiriesModule, AdminAnswerInquiryModule] })
export class WebsiteModule {}
