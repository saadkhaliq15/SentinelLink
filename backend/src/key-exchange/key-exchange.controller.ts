import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ConfirmKeyExchangeDto } from './dto/confirm-key-exchange.dto';
import { InitiateKeyExchangeDto } from './dto/initiate-key-exchange.dto';
import { RespondKeyExchangeDto } from './dto/respond-key-exchange.dto';
import { KeyExchangeService } from './key-exchange.service';

@Controller('key-exchange')
@UseGuards(JwtAuthGuard)
export class KeyExchangeController {
  constructor(private keyExchangeService: KeyExchangeService) {}

  @Post('initiate')
  async initiate(
    @Request() req: any,
    @Body() initiateDto: InitiateKeyExchangeDto,
  ) {
    const initiatorId = req.user.userId;

    const keyExchange = await this.keyExchangeService.initiate(
      initiatorId,
      initiateDto.responderId,
      initiateDto.initiatorPublicKey,
      initiateDto.initiatorSignature,
    );

    return {
      id: keyExchange._id.toString(),
      initiatorId: keyExchange.initiatorId.toString(),
      responderId: keyExchange.responderId.toString(),
      status: keyExchange.status,
      createdAt: keyExchange.createdAt,
      expiresAt: keyExchange.expiresAt,
    };
  }

  @Post('respond')
  async respond(
    @Request() req: any,
    @Body() respondDto: RespondKeyExchangeDto,
  ) {
    const responderId = req.user.userId;

    const keyExchange = await this.keyExchangeService.respond(
      respondDto.keyExchangeId,
      responderId,
      respondDto.responderPublicKey,
      respondDto.responderSignature,
    );

    return {
      id: keyExchange._id.toString(),
      initiatorId: keyExchange.initiatorId.toString(),
      responderId: keyExchange.responderId.toString(),
      status: keyExchange.status,
      initiatorPublicKey: keyExchange.initiatorPublicKey,
      initiatorSignature: keyExchange.initiatorSignature,
      responderPublicKey: keyExchange.responderPublicKey,
      responderSignature: keyExchange.responderSignature,
      createdAt: keyExchange.createdAt,
      expiresAt: keyExchange.expiresAt,
    };
  }

  @Post('confirm')
  async confirm(
    @Request() req: any,
    @Body() confirmDto: ConfirmKeyExchangeDto,
  ) {
    const userId = req.user.userId;

    const keyExchange = await this.keyExchangeService.confirm(
      confirmDto.keyExchangeId,
      userId,
      confirmDto.keyConfirmation,
    );

    return {
      id: keyExchange._id.toString(),
      initiatorId: keyExchange.initiatorId.toString(),
      responderId: keyExchange.responderId.toString(),
      status: keyExchange.status,
      keyConfirmation: keyExchange.keyConfirmation,
      completedAt: keyExchange.completedAt,
    };
  }

  @Get('pending')
  async getPendingKeyExchanges(@Request() req: any) {
    const userId = req.user.userId;

    const pendingExchanges =
      await this.keyExchangeService.findPendingForResponder(userId);

    return pendingExchanges.map((keyExchange) => ({
      id: keyExchange._id.toString(),
      initiatorId: keyExchange.initiatorId.toString(),
      responderId: keyExchange.responderId.toString(),
      status: keyExchange.status,
      createdAt: keyExchange.createdAt,
      expiresAt: keyExchange.expiresAt,
    }));
  }

  @Get('pending/:otherUserId')
  async getPendingKeyExchangeWithUser(
    @Request() req: any,
    @Param('otherUserId') otherUserId: string,
  ) {
    const userId = req.user.userId;

    const keyExchange = await this.keyExchangeService.findPendingWithUser(
      userId,
      otherUserId,
    );

    if (!keyExchange) {
      throw new NotFoundException(
        'No pending key exchange found with this user',
      );
    }

    // Verify user is a participant
    const isInitiator = keyExchange.initiatorId.toString() === userId;
    const isResponder = keyExchange.responderId.toString() === userId;

    if (!isInitiator && !isResponder) {
      throw new UnauthorizedException(
        'You are not authorized to view this key exchange',
      );
    }

    return {
      id: keyExchange._id.toString(),
      initiatorId: keyExchange.initiatorId.toString(),
      responderId: keyExchange.responderId.toString(),
      status: keyExchange.status,
      initiatorPublicKey: keyExchange.initiatorPublicKey,
      responderPublicKey: keyExchange.responderPublicKey,
      initiatorSignature: keyExchange.initiatorSignature,
      responderSignature: keyExchange.responderSignature,
      keyConfirmation: keyExchange.keyConfirmation,
      createdAt: keyExchange.createdAt,
      completedAt: keyExchange.completedAt,
      expiresAt: keyExchange.expiresAt,
    };
  }

  @Get(':id')
  async getKeyExchange(@Request() req: any, @Param('id') id: string) {
    const userId = req.user.userId;

    const keyExchange = await this.keyExchangeService.findById(id);
    if (!keyExchange) {
      throw new NotFoundException('Key exchange not found');
    }

    // Verify user is a participant
    const isInitiator = keyExchange.initiatorId.toString() === userId;
    const isResponder = keyExchange.responderId.toString() === userId;

    if (!isInitiator && !isResponder) {
      throw new UnauthorizedException(
        'You are not authorized to view this key exchange',
      );
    }

    return {
      id: keyExchange._id.toString(),
      initiatorId: keyExchange.initiatorId.toString(),
      responderId: keyExchange.responderId.toString(),
      status: keyExchange.status,
      initiatorPublicKey: keyExchange.initiatorPublicKey,
      responderPublicKey: keyExchange.responderPublicKey,
      initiatorSignature: keyExchange.initiatorSignature,
      responderSignature: keyExchange.responderSignature,
      keyConfirmation: keyExchange.keyConfirmation,
      createdAt: keyExchange.createdAt,
      completedAt: keyExchange.completedAt,
      expiresAt: keyExchange.expiresAt,
    };
  }
}
