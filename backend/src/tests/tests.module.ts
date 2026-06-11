import { Module } from '@nestjs/common';

import { EnrollmentsModule } from '../enrollments/enrollments.module';

import { TestsController } from './tests.controller';
import { TestsService } from './tests.service';

@Module({
  imports: [EnrollmentsModule],
  controllers: [TestsController],
  providers: [TestsService],
  exports: [TestsService],
})
export class TestsModule {}
