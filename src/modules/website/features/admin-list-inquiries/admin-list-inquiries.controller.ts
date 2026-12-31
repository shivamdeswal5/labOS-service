import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';
import type { Inquiry } from '../../domain/inquiry/inquiry.entity';
import { INQUIRY_REPOSITORY_TOKEN, type IInquiryRepository } from '../../domain/inquiry/interfaces/inquiry.repository.interface';

@Controller('website/admin/inquiries')
@UseGuards(SuperAdminGuard)
export class AdminListInquiriesController {
  constructor(@Inject(INQUIRY_REPOSITORY_TOKEN) private readonly inquiries: IInquiryRepository) {}

  @Get()
  execute(): Promise<Inquiry[]> {
    return this.inquiries.findLatest();
  }
}
