import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserService } from '../users/user.service';
import {
  KeyExchange,
  KeyExchangeDocument,
  KeyExchangeStatus,
} from './schemas/key-exchange.schema';
import { SecurityLogsService } from '../security-logs/security-logs.service';
import { SecurityEventType } from '../security-logs/schemas/security-log.schema';

@Injectable()
export class KeyExchangeService {
  constructor(
    @InjectModel(KeyExchange.name)
    private keyExchangeModel: Model<KeyExchangeDocument>,
    private userService: UserService,
    private securityLogsService: SecurityLogsService,
  ) {}

  async initiate(
    initiatorId: string,
    responderId: string,
    initiatorPublicKey: string,
    initiatorSignature: string,
  ): Promise<KeyExchangeDocument> {
    try {
      // Validate users exist and are different
      await this.validateUsers(initiatorId, responderId);

      // Check for existing active exchange
      const existingExchange = await this.findActiveExchange(
        initiatorId,
        responderId,
      );
      if (existingExchange) {
        // Log failed key exchange
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
          userId: initiatorId,
          metadata: { responderId, reason: 'Active exchange already exists' },
          errorMessage: 'An active key exchange already exists between these users',
        });
        throw new BadRequestException(
          'An active key exchange already exists between these users',
        );
      }

      // Set expiration to 1 hour from now
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      const keyExchange = new this.keyExchangeModel({
        initiatorId: new Types.ObjectId(initiatorId),
        responderId: new Types.ObjectId(responderId),
        status: KeyExchangeStatus.PENDING,
        initiatorPublicKey,
        initiatorSignature,
        expiresAt,
      });

      const savedExchange = await keyExchange.save();

      // Log successful key exchange initiation
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.KEY_EXCHANGE_INITIATED,
        userId: initiatorId,
        metadata: { 
          responderId, 
          keyExchangeId: savedExchange._id.toString(),
          expiresAt: savedExchange.expiresAt,
        },
      });

      return savedExchange;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Log unexpected errors
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
        userId: initiatorId,
        metadata: { responderId },
        errorMessage: error.message,
      });
      throw error;
    }
  }

  async respond(
    keyExchangeId: string,
    responderId: string,
    responderPublicKey: string,
    responderSignature: string,
  ): Promise<KeyExchangeDocument> {
    const keyExchange = await this.findById(keyExchangeId);
    if (!keyExchange) {
      throw new NotFoundException('Key exchange not found');
    }

    // Verify responder matches
    if (keyExchange.responderId.toString() !== responderId) {
      throw new UnauthorizedException(
        'You are not authorized to respond to this key exchange',
      );
    }

    // Check status - allow responding if pending or in_progress (idempotent response)
    // If already in_progress, allow updating the response (useful for retries)
    if (
      keyExchange.status !== KeyExchangeStatus.PENDING &&
      keyExchange.status !== KeyExchangeStatus.IN_PROGRESS
    ) {
      throw new BadRequestException(
        `Cannot respond to key exchange with status: ${keyExchange.status}`,
      );
    }

    // If already in_progress and responder has already provided data, check if it's the same user
    if (
      keyExchange.status === KeyExchangeStatus.IN_PROGRESS &&
      keyExchange.responderPublicKey &&
      keyExchange.responderSignature
    ) {
      // Allow updating response (idempotent) - same responder can retry
      // This handles cases where the frontend retries after a network error
    }

    // Check expiration
    if (new Date() > keyExchange.expiresAt) {
      keyExchange.status = KeyExchangeStatus.FAILED;
      await keyExchange.save();
      throw new BadRequestException('Key exchange has expired');
    }

    keyExchange.responderPublicKey = responderPublicKey;
    keyExchange.responderSignature = responderSignature;
    keyExchange.status = KeyExchangeStatus.IN_PROGRESS;

    return keyExchange.save();
  }

  async confirm(
    keyExchangeId: string,
    userId: string,
    keyConfirmation: string,
  ): Promise<KeyExchangeDocument> {
    try {
      const keyExchange = await this.findById(keyExchangeId);
      if (!keyExchange) {
        // Log failed confirmation
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
          userId,
          metadata: { keyExchangeId },
          errorMessage: 'Key exchange not found',
        });
        throw new NotFoundException('Key exchange not found');
      }

      // Verify user is a participant
      const isInitiator = keyExchange.initiatorId.toString() === userId;
      const isResponder = keyExchange.responderId.toString() === userId;

      if (!isInitiator && !isResponder) {
        // Log unauthorized access attempt
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
          userId,
          metadata: { keyExchangeId },
          errorMessage: 'Unauthorized access to key exchange',
        });
        throw new UnauthorizedException(
          'You are not authorized to confirm this key exchange',
        );
      }

      // Check status
      if (keyExchange.status !== KeyExchangeStatus.IN_PROGRESS) {
        // Log failed confirmation
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
          userId,
          metadata: { keyExchangeId, status: keyExchange.status },
          errorMessage: `Cannot confirm key exchange with status: ${keyExchange.status}`,
        });
        throw new BadRequestException(
          `Cannot confirm key exchange with status: ${keyExchange.status}`,
        );
      }

      // Check expiration
      if (new Date() > keyExchange.expiresAt) {
        keyExchange.status = KeyExchangeStatus.FAILED;
        await keyExchange.save();
        // Log expired key exchange
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
          userId,
          metadata: { keyExchangeId, expiresAt: keyExchange.expiresAt },
          errorMessage: 'Key exchange has expired',
        });
        throw new BadRequestException('Key exchange has expired');
      }

      keyExchange.keyConfirmation = true;
      keyExchange.status = KeyExchangeStatus.COMPLETED;
      keyExchange.completedAt = new Date();

      const completedExchange = await keyExchange.save();

      // Log successful key exchange completion
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.KEY_EXCHANGE_COMPLETED,
        userId,
        metadata: {
          keyExchangeId: completedExchange._id.toString(),
          initiatorId: completedExchange.initiatorId.toString(),
          responderId: completedExchange.responderId.toString(),
          completedAt: completedExchange.completedAt,
        },
      });

      return completedExchange;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof UnauthorizedException || error instanceof BadRequestException) {
        throw error;
      }
      // Log unexpected errors
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.KEY_EXCHANGE_FAILED,
        userId,
        metadata: { keyExchangeId },
        errorMessage: error.message,
      });
      throw error;
    }
  }

  async findById(keyExchangeId: string): Promise<KeyExchangeDocument | null> {
    return this.keyExchangeModel.findById(keyExchangeId).exec();
  }

  async findActiveExchange(
    userId1: string,
    userId2: string,
  ): Promise<KeyExchangeDocument | null> {
    return this.keyExchangeModel
      .findOne({
        $or: [
          {
            initiatorId: new Types.ObjectId(userId1),
            responderId: new Types.ObjectId(userId2),
          },
          {
            initiatorId: new Types.ObjectId(userId2),
            responderId: new Types.ObjectId(userId1),
          },
        ],
        status: {
          $in: [KeyExchangeStatus.PENDING, KeyExchangeStatus.IN_PROGRESS],
        },
      })
      .exec();
  }

  async findPendingForResponder(
    responderId: string,
  ): Promise<KeyExchangeDocument[]> {
    return this.keyExchangeModel
      .find({
        responderId: new Types.ObjectId(responderId),
        status: KeyExchangeStatus.PENDING,
        expiresAt: { $gt: new Date() }, // Not expired
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findPendingWithUser(
    userId: string,
    otherUserId: string,
  ): Promise<KeyExchangeDocument | null> {
    return this.keyExchangeModel
      .findOne({
        $or: [
          {
            initiatorId: new Types.ObjectId(userId),
            responderId: new Types.ObjectId(otherUserId),
          },
          {
            initiatorId: new Types.ObjectId(otherUserId),
            responderId: new Types.ObjectId(userId),
          },
        ],
        status: {
          $in: [KeyExchangeStatus.PENDING, KeyExchangeStatus.IN_PROGRESS],
        },
        expiresAt: { $gt: new Date() }, // Not expired
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  async validateUsers(userId1: string, userId2: string): Promise<void> {
    // Check users are different
    if (userId1 === userId2) {
      throw new BadRequestException(
        'Initiator and responder must be different users',
      );
    }

    // Check both users exist
    const user1 = await this.userService.findById(userId1);
    if (!user1) {
      throw new NotFoundException('Initiator user not found');
    }

    const user2 = await this.userService.findById(userId2);
    if (!user2) {
      throw new NotFoundException('Responder user not found');
    }
  }
}
