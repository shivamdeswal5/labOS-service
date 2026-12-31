import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from 'src/modules/shared/decorators/public.decorator';
import { INQUIRY_REPOSITORY_TOKEN, type IInquiryRepository } from '../../domain/inquiry/interfaces/inquiry.repository.interface';
import { SendInquiryDto } from './send-inquiry.dto';

/** The contact form of the website. Open to everyone, so it is kept slow. */
@Controller('website/inquiries')
export class SendInquiryController {
  constructor(@Inject(INQUIRY_REPOSITORY_TOKEN) private readonly inquiries: IInquiryRepository) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async execute(@Body() dto: SendInquiryDto): Promise<void> {
    await this.inquiries.add(dto);
  }
}
