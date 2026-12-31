import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Inquiry } from '../../domain/inquiry/inquiry.entity';
import { INQUIRY_REPOSITORY_TOKEN } from '../../domain/inquiry/interfaces/inquiry.repository.interface';
import { InquiryRepository } from './repositories/inquiry.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Inquiry])],
  providers: [{ provide: INQUIRY_REPOSITORY_TOKEN, useClass: InquiryRepository }],
  exports: [INQUIRY_REPOSITORY_TOKEN],
})
export class WebsiteDatabaseModule {}
