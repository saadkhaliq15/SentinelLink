import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MessageDocument = Message & Document;

@Schema({ timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  senderId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  receiverId: Types.ObjectId;

  @Prop({ type: String, required: true })
  ciphertext: string; // Base64-encoded encrypted message

  @Prop({ type: String, required: true })
  iv: string; // Base64-encoded initialization vector (12 bytes)

  @Prop({ type: String, required: true })
  authTag: string; // Base64-encoded authentication tag (16 bytes)

  @Prop({ type: String, required: true, unique: true })
  nonce: string; // Unique nonce for replay protection

  @Prop({ type: Date, required: true, index: true })
  timestamp: Date; // Message creation timestamp

  @Prop({ type: Number, required: true })
  sequenceNumber: number; // Message sequence number

  createdAt?: Date;
  updatedAt?: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Create compound index for efficient conversation queries
MessageSchema.index({ senderId: 1, receiverId: 1, createdAt: -1 });
MessageSchema.index({ timestamp: -1 });
MessageSchema.index({ sequenceNumber: 1 });
