import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum SecurityEventType {
  AUTH_LOGIN_SUCCESS = 'AUTH_LOGIN_SUCCESS',
  AUTH_LOGIN_FAILED = 'AUTH_LOGIN_FAILED',
  AUTH_REGISTER_SUCCESS = 'AUTH_REGISTER_SUCCESS',
  AUTH_REGISTER_FAILED = 'AUTH_REGISTER_FAILED',
  KEY_EXCHANGE_INITIATED = 'KEY_EXCHANGE_INITIATED',
  KEY_EXCHANGE_COMPLETED = 'KEY_EXCHANGE_COMPLETED',
  KEY_EXCHANGE_FAILED = 'KEY_EXCHANGE_FAILED',
  MESSAGE_DECRYPT_FAILED = 'MESSAGE_DECRYPT_FAILED',
  MESSAGE_SENT = 'MESSAGE_SENT',
  MESSAGE_RECEIVED = 'MESSAGE_RECEIVED',
  REPLAY_ATTACK_DETECTED = 'REPLAY_ATTACK_DETECTED',
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',
  FILE_UPLOAD_SUCCESS = 'FILE_UPLOAD_SUCCESS',
  FILE_UPLOAD_FAILED = 'FILE_UPLOAD_FAILED',
  FILE_DOWNLOAD_SUCCESS = 'FILE_DOWNLOAD_SUCCESS',
  FILE_DOWNLOAD_FAILED = 'FILE_DOWNLOAD_FAILED',
  SERVER_METADATA_ACCESS = 'SERVER_METADATA_ACCESS',
}

@Schema({ timestamps: true })
export class SecurityLog extends Document {
  @Prop({ required: true, enum: SecurityEventType })
  eventType: SecurityEventType;

  @Prop({ required: false })
  userId?: string;

  @Prop({ required: false })
  username?: string;

  @Prop({ required: false })
  ipAddress?: string;

  @Prop({ type: Object, required: false })
  metadata?: Record<string, any>;

  @Prop({ required: false })
  errorMessage?: string;

  @Prop({ required: true, default: () => new Date() })
  timestamp: Date;
}

export const SecurityLogSchema = SchemaFactory.createForClass(SecurityLog);
