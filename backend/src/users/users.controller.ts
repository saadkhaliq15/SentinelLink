import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Request,
  UseGuards,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdatePublicKeyDto } from './dto/update-public-key.dto';
import { validateRSAPublicKey } from './utils/public-key-validator';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private userService: UserService) {}

  @Get(':id')
  async getUser(@Param('id') id: string) {
    const user = await this.userService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Return user without sensitive information
    return {
      id: user._id.toString(),
      username: user.username,
      publicKey: user.publicKey,
      createdAt: user.createdAt,
    };
  }

  @Get()
  async listUsers() {
    const users = await this.userService.findAll();

    // Return users without sensitive information
    return {
      users: users.map((user) => ({
        id: user._id.toString(),
        username: user.username,
        publicKey: user.publicKey,
        createdAt: user.createdAt,
      })),
      total: users.length,
    };
  }

  @Put(':id/public-key')
  async updatePublicKey(
    @Request() req: any,
    @Param('id') id: string,
    @Body() updateDto: UpdatePublicKeyDto,
  ) {
    const userId = req.user.userId;

    // Verify user can only update their own public key
    if (userId !== id) {
      throw new UnauthorizedException(
        'You can only update your own public key',
      );
    }

    // Validate public key format
    const validation = validateRSAPublicKey(updateDto.publicKey);
    if (!validation.isValid) {
      throw new BadRequestException(
        validation.error || 'Invalid public key format',
      );
    }

    const user = await this.userService.updatePublicKey(
      id,
      updateDto.publicKey,
    );
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user._id.toString(),
      username: user.username,
      publicKey: user.publicKey,
      createdAt: user.createdAt,
    };
  }
}
