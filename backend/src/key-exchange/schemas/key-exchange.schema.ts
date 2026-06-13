import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type KeyExchangeDocument = KeyExchange & Document;

export enum KeyExchangeStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Schema({ timestamps: true })
export class KeyExchange {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  initiatorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  responderId: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(KeyExchangeStatus),
    required: true,
    default: KeyExchangeStatus.PENDING,
    index: true,
  })
  status: KeyExchangeStatus;

  @Prop({ type: String, required: true })
  initiatorPublicKey: string; // ECDH public key (base64)

  @Prop({ type: String, required: false })
  responderPublicKey?: string; // ECDH public key (base64)

  @Prop({ type: String, required: true })
  initiatorSignature: string; // RSA signature (base64)

  @Prop({ type: String, required: false })
  responderSignature?: string; // RSA signature (base64)

  @Prop({ type: Boolean, default: false })
  keyConfirmation: boolean;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ type: Date, required: false })
  completedAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const KeyExchangeSchema = SchemaFactory.createForClass(KeyExchange);

// Create compound index for efficient queries
KeyExchangeSchema.index({ initiatorId: 1, responderId: 1, status: 1 });
KeyExchangeSchema.index({ expiresAt: 1 });
