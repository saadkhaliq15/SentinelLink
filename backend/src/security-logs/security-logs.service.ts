import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SecurityLog, SecurityEventType } from './schemas/security-log.schema';
import * as winston from 'winston';
import { MongoDB } from 'winston-mongodb';

export interface LogSecurityEventDto {
  eventType: SecurityEventType;
  userId?: string;
  username?: string;
  ipAddress?: string;
  metadata?: Record<string, any>;
  errorMessage?: string;
}

@Injectable()
export class SecurityLogsService {
  private logger: winston.Logger;

  constructor(
    @InjectModel(SecurityLog.name)
    private securityLogModel: Model<SecurityLog>,
  ) {
    // Configure Winston logger
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
      ),
      transports: [
        // Console transport for development
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
          ),
        }),
        // File transport for persistent logs
        new winston.transports.File({
          filename: 'logs/security-error.log',
          level: 'error',
        }),
        new winston.transports.File({
          filename: 'logs/security-combined.log',
        }),
      ],
    });
  }

  /**
   * Log a security event to both Winston and MongoDB
   */
  async logSecurityEvent(dto: LogSecurityEventDto): Promise<SecurityLog> {
    const { eventType, userId, username, ipAddress, metadata, errorMessage } =
      dto;

    // Log to Winston
    const logLevel = this.getLogLevel(eventType);
    this.logger.log(logLevel, 'Security Event', {
      eventType,
      userId,
      username,
      ipAddress,
      metadata,
      errorMessage,
      timestamp: new Date(),
    });

    // Save to MongoDB
    const securityLog = new this.securityLogModel({
      eventType,
      userId,
      username,
      ipAddress,
      metadata,
      errorMessage,
      timestamp: new Date(),
    });

    return await securityLog.save();
  }

  /**
   * Get all security logs with optional filtering
   */
  async getSecurityLogs(
    eventType?: SecurityEventType,
    userId?: string,
    limit: number = 100,
  ): Promise<SecurityLog[]> {
    const query: any = {};

    if (eventType) {
      query.eventType = eventType;
    }

    if (userId) {
      query.userId = userId;
    }

    return await this.securityLogModel
      .find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  }

  /**
   * Get security logs for a specific time range
   */
  async getSecurityLogsByDateRange(
    startDate: Date,
    endDate: Date,
  ): Promise<SecurityLog[]> {
    return await this.securityLogModel
      .find({
        timestamp: {
          $gte: startDate,
          $lte: endDate,
        },
      })
      .sort({ timestamp: -1 })
      .exec();
  }

  /**
   * Get statistics about security events
   */
  async getSecurityStatistics(): Promise<any> {
    const stats = await this.securityLogModel.aggregate([
      {
        $group: {
          _id: '$eventType',
          count: { $sum: 1 },
          lastOccurrence: { $max: '$timestamp' },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    return stats;
  }

  /**
   * Get failed authentication attempts
   */
  async getFailedAuthAttempts(
    limit: number = 50,
  ): Promise<SecurityLog[]> {
    return await this.securityLogModel
      .find({
        eventType: {
          $in: [
            SecurityEventType.AUTH_LOGIN_FAILED,
            SecurityEventType.AUTH_REGISTER_FAILED,
          ],
        },
      })
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  }

  /**
   * Get security threats (replay attacks, invalid signatures)
   */
  async getSecurityThreats(limit: number = 50): Promise<SecurityLog[]> {
    return await this.securityLogModel
      .find({
        eventType: {
          $in: [
            SecurityEventType.REPLAY_ATTACK_DETECTED,
            SecurityEventType.INVALID_SIGNATURE,
            SecurityEventType.MESSAGE_DECRYPT_FAILED,
          ],
        },
      })
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  }

  /**
   * Determine log level based on event type
   */
  private getLogLevel(eventType: SecurityEventType): string {
    const errorEvents = [
      SecurityEventType.AUTH_LOGIN_FAILED,
      SecurityEventType.AUTH_REGISTER_FAILED,
      SecurityEventType.KEY_EXCHANGE_FAILED,
      SecurityEventType.MESSAGE_DECRYPT_FAILED,
      SecurityEventType.REPLAY_ATTACK_DETECTED,
      SecurityEventType.INVALID_SIGNATURE,
      SecurityEventType.FILE_UPLOAD_FAILED,
      SecurityEventType.FILE_DOWNLOAD_FAILED,
    ];

    return errorEvents.includes(eventType) ? 'error' : 'info';
  }
}
