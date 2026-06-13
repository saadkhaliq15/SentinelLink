import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type FileDocument = FileEntity & Document;

@Schema({ timestamps: true, collection: 'files' })
export class FileEntity {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  uploaderId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  recipientId: Types.ObjectId;

  @Prop({ type: String, required: true })
  filename: string;

  @Prop({ type: String, required: true })
  mimeType: string;

  @Prop({ type: Number, required: true })
  fileSize: number;

  // Store ciphertext as Buffer for efficient binary storage
  @Prop({ type: Buffer, required: true })
  ciphertext: Buffer;

  @Prop({ type: String, required: true })
  iv: string;

  @Prop({ type: String, required: true })
  authTag: string;

  @Prop({ type: String, required: true })
  nonce: string;

  @Prop({ type: Date, required: true, index: true })
  timestamp: Date;

  @Prop({ type: Number, required: true })
  sequenceNumber: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const FileSchema = SchemaFactory.createForClass(FileEntity);

// Indexes for efficient file queries and replay protection
FileSchema.index({ uploaderId: 1, recipientId: 1, createdAt: -1 });
FileSchema.index({ nonce: 1 }, { unique: true });
FileSchema.index({ timestamp: -1 });
FileSchema.index({ sequenceNumber: 1 });
