import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserService } from '../users/user.service';
import { Message, MessageDocument } from './schemas/message.schema';
import { SecurityLogsService } from '../security-logs/security-logs.service';
import { SecurityEventType } from '../security-logs/schemas/security-log.schema';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name)
    private messageModel: Model<MessageDocument>,
    private userService: UserService,
    private securityLogsService: SecurityLogsService,
  ) {}

  async create(
    senderId: string,
    receiverId: string,
    ciphertext: string,
    iv: string,
    authTag: string,
    nonce: string,
    timestamp: Date,
    sequenceNumber: number,
  ): Promise<MessageDocument> {
    try {
      // Validate users exist and are different
      await this.validateUsers(senderId, receiverId);

      // Check for duplicate nonce
      const existingMessage = await this.messageModel.findOne({ nonce }).exec();
      if (existingMessage) {
        // Log replay attack detection
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.REPLAY_ATTACK_DETECTED,
          userId: senderId,
          metadata: {
            receiverId,
            nonce,
            sequenceNumber,
            existingMessageId: existingMessage._id.toString(),
          },
          errorMessage: 'Nonce already exists. Message may be a replay.',
        });
        throw new BadRequestException(
          'Nonce already exists. Message may be a replay.',
        );
      }

      const message = new this.messageModel({
        senderId: new Types.ObjectId(senderId),
        receiverId: new Types.ObjectId(receiverId),
        ciphertext,
        iv,
        authTag,
        nonce,
        timestamp,
        sequenceNumber,
      });

      const savedMessage = await message.save();

      // Log successful message sending
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.MESSAGE_SENT,
        userId: senderId,
        metadata: {
          receiverId,
          messageId: savedMessage._id.toString(),
          sequenceNumber,
          timestamp,
        },
      });

      return savedMessage;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Log unexpected errors as decrypt failures
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.MESSAGE_DECRYPT_FAILED,
        userId: senderId,
        metadata: { receiverId },
        errorMessage: error.message,
      });
      throw error;
    }
  }

  async findByConversation(
    userId1: string,
    userId2: string,
    page: number = 1,
    limit: number = 50,
    sort: string = 'createdAt',
    order: 'asc' | 'desc' = 'desc',
  ): Promise<{
    messages: MessageDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    // Validate both users exist
    const user1 = await this.userService.findById(userId1);
    const user2 = await this.userService.findById(userId2);

    if (!user1 || !user2) {
      throw new NotFoundException('One or both users not found');
    }

    // Find messages where user1 and user2 are sender/receiver in either direction
    const query = {
      $or: [
        {
          senderId: new Types.ObjectId(userId1),
          receiverId: new Types.ObjectId(userId2),
        },
        {
          senderId: new Types.ObjectId(userId2),
          receiverId: new Types.ObjectId(userId1),
        },
      ],
    };

    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj: Record<string, 1 | -1> = {};
    sortObj[sort] = sortOrder;

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      this.messageModel
        .find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.messageModel.countDocuments(query).exec(),
    ]);

    return {
      messages,
      total,
      page,
      limit,
    };
  }

  async findById(messageId: string): Promise<MessageDocument | null> {
    return this.messageModel.findById(messageId).exec();
  }

  async validateUsers(userId1: string, userId2: string): Promise<void> {
    // Check users are different
    if (userId1 === userId2) {
      throw new BadRequestException(
        'Sender and receiver must be different users',
      );
    }

    // Check both users exist
    const user1 = await this.userService.findById(userId1);
    if (!user1) {
      throw new NotFoundException('Sender user not found');
    }

    const user2 = await this.userService.findById(userId2);
    if (!user2) {
      throw new NotFoundException('Receiver user not found');
    }
  }
}
