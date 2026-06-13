import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserService } from '../users/user.service';
import { FileDocument, FileEntity } from './schemas/file.schema';
import { SecurityLogsService } from '../security-logs/security-logs.service';
import { SecurityEventType } from '../security-logs/schemas/security-log.schema';

@Injectable()
export class FilesService {
  constructor(
    @InjectModel(FileEntity.name)
    private fileModel: Model<FileDocument>,
    private userService: UserService,
    private securityLogsService: SecurityLogsService,
  ) {}

  async upload(
    uploaderId: string,
    recipientId: string,
    filename: string,
    mimeType: string,
    fileSize: number,
    ciphertextBase64: string,
    iv: string,
    authTag: string,
    nonce: string,
    timestamp: Date,
    sequenceNumber: number,
  ): Promise<FileDocument> {
    try {
      await this.validateUsers(uploaderId, recipientId);

      // Check for duplicate nonce (replay protection)
      const existing = await this.fileModel.findOne({ nonce }).exec();
      if (existing) {
        // Log replay attack detection
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.REPLAY_ATTACK_DETECTED,
          userId: uploaderId,
          metadata: {
            recipientId,
            filename,
            nonce,
            existingFileId: existing._id.toString(),
          },
          errorMessage: 'Nonce already exists. File may be a replay.',
        });
        throw new BadRequestException(
          'Nonce already exists. File may be a replay.',
        );
      }

      let ciphertext: Buffer;
      try {
        ciphertext = Buffer.from(ciphertextBase64, 'base64');
      } catch {
        // Log failed upload
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.FILE_UPLOAD_FAILED,
          userId: uploaderId,
          metadata: { recipientId, filename },
          errorMessage: 'Invalid ciphertext encoding',
        });
        throw new BadRequestException('Invalid ciphertext encoding');
      }

      const fileDoc = new this.fileModel({
        uploaderId: new Types.ObjectId(uploaderId),
        recipientId: new Types.ObjectId(recipientId),
        filename,
        mimeType,
        fileSize,
        ciphertext,
        iv,
        authTag,
        nonce,
        timestamp,
        sequenceNumber,
      });

      const savedFile = await fileDoc.save();

      // Log successful file upload and server metadata access
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.FILE_UPLOAD_SUCCESS,
        userId: uploaderId,
        metadata: {
          recipientId,
          fileId: savedFile._id.toString(),
          filename,
          mimeType,
          fileSize,
          sequenceNumber,
        },
      });

      // Log server-side metadata access
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.SERVER_METADATA_ACCESS,
        userId: uploaderId,
        metadata: {
          action: 'file_upload',
          fileId: savedFile._id.toString(),
          filename,
          mimeType,
          fileSize,
        },
      });

      return savedFile;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Log unexpected errors
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.FILE_UPLOAD_FAILED,
        userId: uploaderId,
        metadata: { recipientId, filename },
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
    files: FileDocument[];
    total: number;
    page: number;
    limit: number;
  }> {
    const user1 = await this.userService.findById(userId1);
    const user2 = await this.userService.findById(userId2);

    if (!user1 || !user2) {
      throw new NotFoundException('One or both users not found');
    }

    const query = {
      $or: [
        {
          uploaderId: new Types.ObjectId(userId1),
          recipientId: new Types.ObjectId(userId2),
        },
        {
          uploaderId: new Types.ObjectId(userId2),
          recipientId: new Types.ObjectId(userId1),
        },
      ],
    };

    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj: Record<string, 1 | -1> = {};
    sortObj[sort] = sortOrder;

    const skip = (page - 1) * limit;

    const [files, total] = await Promise.all([
      this.fileModel.find(query).sort(sortObj).skip(skip).limit(limit).exec(),
      this.fileModel.countDocuments(query).exec(),
    ]);

    return {
      files,
      total,
      page,
      limit,
    };
  }

  async findById(fileId: string, requesterId: string): Promise<FileDocument> {
    try {
      if (!/^[0-9a-fA-F]{24}$/.test(fileId)) {
        // Log failed download
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.FILE_DOWNLOAD_FAILED,
          userId: requesterId,
          metadata: { fileId },
          errorMessage: 'Invalid file ID format',
        });
        throw new BadRequestException('Invalid file ID format');
      }

      const file = await this.fileModel.findById(fileId).exec();
      if (!file) {
        // Log failed download
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.FILE_DOWNLOAD_FAILED,
          userId: requesterId,
          metadata: { fileId },
          errorMessage: 'File not found',
        });
        throw new NotFoundException('File not found');
      }

      const isUploader = file.uploaderId.toString() === requesterId;
      const isRecipient = file.recipientId.toString() === requesterId;

      if (!isUploader && !isRecipient) {
        // Log unauthorized access attempt
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.FILE_DOWNLOAD_FAILED,
          userId: requesterId,
          metadata: {
            fileId,
            uploaderId: file.uploaderId.toString(),
            recipientId: file.recipientId.toString(),
          },
          errorMessage: 'Unauthorized file access attempt',
        });
        throw new UnauthorizedException(
          'You are not authorized to access this file',
        );
      }

      // Log successful file download and server metadata access
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.FILE_DOWNLOAD_SUCCESS,
        userId: requesterId,
        metadata: {
          fileId: file._id.toString(),
          filename: file.filename,
          mimeType: file.mimeType,
          fileSize: file.fileSize,
          uploaderId: file.uploaderId.toString(),
          recipientId: file.recipientId.toString(),
        },
      });

      // Log server-side metadata access
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.SERVER_METADATA_ACCESS,
        userId: requesterId,
        metadata: {
          action: 'file_download',
          fileId: file._id.toString(),
          filename: file.filename,
          mimeType: file.mimeType,
          fileSize: file.fileSize,
        },
      });

      return file;
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException || error instanceof UnauthorizedException) {
        throw error;
      }
      // Log unexpected errors
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.FILE_DOWNLOAD_FAILED,
        userId: requesterId,
        metadata: { fileId },
        errorMessage: error.message,
      });
      throw error;
    }
  }

  async validateUsers(uploaderId: string, recipientId: string): Promise<void> {
    if (uploaderId === recipientId) {
      throw new BadRequestException(
        'Uploader and recipient must be different users',
      );
    }

    const uploader = await this.userService.findById(uploaderId);
    if (!uploader) {
      throw new NotFoundException('Uploader user not found');
    }

    const recipient = await this.userService.findById(recipientId);
    if (!recipient) {
      throw new NotFoundException('Recipient user not found');
    }
  }
}
