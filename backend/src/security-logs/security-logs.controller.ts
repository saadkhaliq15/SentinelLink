import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SecurityLogsService } from './security-logs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SecurityEventType } from './schemas/security-log.schema';

@Controller('security-logs')
@UseGuards(JwtAuthGuard)
export class SecurityLogsController {
  constructor(private readonly securityLogsService: SecurityLogsService) {}

  @Get()
  async getSecurityLogs(
    @Query('eventType') eventType?: SecurityEventType,
    @Query('userId') userId?: string,
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 100;
    return this.securityLogsService.getSecurityLogs(
      eventType,
      userId,
      limitNum,
    );
  }

  @Get('statistics')
  async getStatistics() {
    return this.securityLogsService.getSecurityStatistics();
  }

  @Get('failed-auth')
  async getFailedAuthAttempts(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    return this.securityLogsService.getFailedAuthAttempts(limitNum);
  }

  @Get('threats')
  async getSecurityThreats(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    return this.securityLogsService.getSecurityThreats(limitNum);
  }

  @Get('date-range')
  async getLogsByDateRange(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return this.securityLogsService.getSecurityLogsByDateRange(start, end);
  }
}
