import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module';

import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { TeacherCoursesController } from './teacher-courses.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [CoursesController, TeacherCoursesController],
  providers: [CoursesService],
  exports: [CoursesService],
})
export class CoursesModule {}
