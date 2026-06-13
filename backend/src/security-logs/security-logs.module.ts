import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SecurityLogsService } from './security-logs.service';
import { SecurityLogsController } from './security-logs.controller';
import { SecurityLog, SecurityLogSchema } from './schemas/security-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SecurityLog.name, schema: SecurityLogSchema },
    ]),
  ],
  controllers: [SecurityLogsController],
  providers: [SecurityLogsService],
  exports: [SecurityLogsService],
})
export class SecurityLogsModule {}
