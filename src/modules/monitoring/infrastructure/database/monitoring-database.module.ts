import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppFault } from '../../domain/app-fault/app-fault.entity';
import { APP_FAULT_REPOSITORY_TOKEN } from '../../domain/app-fault/interfaces/app-fault.repository.interface';
import { AppFaultRepository } from './repositories/app-fault.repository';

@Module({
  imports: [TypeOrmModule.forFeature([AppFault])],
  providers: [{ provide: APP_FAULT_REPOSITORY_TOKEN, useClass: AppFaultRepository }],
  exports: [APP_FAULT_REPOSITORY_TOKEN],
})
export class MonitoringDatabaseModule {}
