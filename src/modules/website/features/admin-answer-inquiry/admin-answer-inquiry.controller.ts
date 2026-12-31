import { Controller, HttpCode, HttpStatus, Inject, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';
import { INQUIRY_REPOSITORY_TOKEN, type IInquiryRepository } from '../../domain/inquiry/interfaces/inquiry.repository.interface';

@Controller('website/admin/inquiries')
@UseGuards(SuperAdminGuard)
export class AdminAnswerInquiryController {
  constructor(@Inject(INQUIRY_REPOSITORY_TOKEN) private readonly inquiries: IInquiryRepository) {}

  @Post(':id/answered')
  @HttpCode(HttpStatus.NO_CONTENT)
  async execute(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    if (!(await this.inquiries.markAnswered(id))) throw new EntityNotFoundException('Inquiry', id);
  }
}
