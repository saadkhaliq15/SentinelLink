import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateMessageDto } from './dto/create-message.dto';
import { GetMessagesDto, SortOrder } from './dto/get-messages.dto';
import { MessagesService } from './messages.service';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Post()
  async createMessage(
    @Request() req: any,
    @Body() createMessageDto: CreateMessageDto,
  ) {
    const senderId = req.user.userId;

    const message = await this.messagesService.create(
      senderId,
      createMessageDto.receiverId,
      createMessageDto.ciphertext,
      createMessageDto.iv,
      createMessageDto.authTag,
      createMessageDto.nonce,
      createMessageDto.timestamp,
      createMessageDto.sequenceNumber,
    );

    return {
      id: message._id.toString(),
      senderId: message.senderId.toString(),
      receiverId: message.receiverId.toString(),
      timestamp: message.timestamp,
      sequenceNumber: message.sequenceNumber,
      createdAt: message.createdAt,
    };
  }

  @Get(':conversationId')
  async getMessages(
    @Request() req: any,
    @Param('conversationId') conversationId: string,
    @Query() query: GetMessagesDto,
  ) {
    const userId = req.user.userId;

    // Validate conversationId is a valid ObjectId format
    if (!/^[0-9a-fA-F]{24}$/.test(conversationId)) {
      throw new BadRequestException('Invalid conversation ID format');
    }

    // Verify user is part of the conversation
    // The conversationId is the other user's ID
    const otherUserId = conversationId;
    const currentUserId = userId;

    // Validate the other user exists
    try {
      await this.messagesService.validateUsers(currentUserId, otherUserId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException('Conversation partner not found');
      }
      throw error;
    }

    const result = await this.messagesService.findByConversation(
      currentUserId,
      otherUserId,
      query.page || 1,
      query.limit || 50,
      query.sort || 'createdAt',
      query.order || SortOrder.DESC,
    );

    return {
      messages: result.messages.map((msg) => ({
        id: msg._id.toString(),
        senderId: msg.senderId.toString(),
        receiverId: msg.receiverId.toString(),
        ciphertext: msg.ciphertext,
        iv: msg.iv,
        authTag: msg.authTag,
        nonce: msg.nonce,
        timestamp: msg.timestamp,
        sequenceNumber: msg.sequenceNumber,
        createdAt: msg.createdAt,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
