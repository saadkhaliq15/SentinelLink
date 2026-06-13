import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadFileDto } from './dto/upload-file.dto';
import { GetFilesDto, SortOrder } from './dto/get-files.dto';
import { FilesService } from './files.service';

@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  async uploadFile(@Request() req: any, @Body() uploadFileDto: UploadFileDto) {
    const uploaderId = req.user.userId;

    const file = await this.filesService.upload(
      uploaderId,
      uploadFileDto.recipientId,
      uploadFileDto.filename,
      uploadFileDto.mimeType,
      uploadFileDto.fileSize,
      uploadFileDto.ciphertext,
      uploadFileDto.iv,
      uploadFileDto.authTag,
      uploadFileDto.nonce,
      uploadFileDto.timestamp,
      uploadFileDto.sequenceNumber,
    );

    return {
      id: file._id.toString(),
      uploaderId: file.uploaderId.toString(),
      recipientId: file.recipientId.toString(),
      filename: file.filename,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      timestamp: file.timestamp,
      createdAt: file.createdAt,
      sequenceNumber: file.sequenceNumber,
    };
  }

  @Get(':conversationId')
  async getFilesForConversation(
    @Request() req: any,
    @Param('conversationId') conversationId: string,
    @Query() query: GetFilesDto,
  ) {
    const userId = req.user.userId;

    if (!/^[0-9a-fA-F]{24}$/.test(conversationId)) {
      throw new BadRequestException('Invalid conversation ID format');
    }

    const otherUserId = conversationId;
    const currentUserId = userId;

    const result = await this.filesService.findByConversation(
      currentUserId,
      otherUserId,
      query.page || 1,
      query.limit || 50,
      query.sort || 'createdAt',
      query.order || SortOrder.DESC,
    );

    return {
      files: result.files.map((file) => ({
        id: file._id.toString(),
        uploaderId: file.uploaderId.toString(),
        recipientId: file.recipientId.toString(),
        filename: file.filename,
        mimeType: file.mimeType,
        fileSize: file.fileSize,
        ciphertext: file.ciphertext.toString('base64'),
        iv: file.iv,
        authTag: file.authTag,
        nonce: file.nonce,
        timestamp: file.timestamp,
        sequenceNumber: file.sequenceNumber,
        createdAt: file.createdAt,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  @Get(':fileId/download')
  async downloadFile(@Request() req: any, @Param('fileId') fileId: string) {
    const requesterId = req.user.userId;

    const file = await this.filesService.findById(fileId, requesterId);

    return {
      id: file._id.toString(),
      uploaderId: file.uploaderId.toString(),
      recipientId: file.recipientId.toString(),
      filename: file.filename,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      ciphertext: file.ciphertext.toString('base64'),
      iv: file.iv,
      authTag: file.authTag,
      nonce: file.nonce,
      timestamp: file.timestamp,
      sequenceNumber: file.sequenceNumber,
      createdAt: file.createdAt,
    };
  }
}
