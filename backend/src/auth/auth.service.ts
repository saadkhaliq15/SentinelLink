import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../users/user.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { SecurityLogsService } from '../security-logs/security-logs.service';
import { SecurityEventType } from '../security-logs/schemas/security-log.schema';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private securityLogsService: SecurityLogsService,
  ) {}

  async register(registerDto: RegisterDto, ipAddress?: string) {
    const { username, password, publicKey } = registerDto;

    try {
      // Check if username already exists
      const userExists = await this.userService.exists(username);
      if (userExists) {
        // Log failed registration
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.AUTH_REGISTER_FAILED,
          username,
          ipAddress,
          errorMessage: 'Username already exists',
        });
        throw new ConflictException('Username already exists');
      }

      // Public key is validated by DTO validator, but we can add additional checks here if needed
      if (!publicKey || !publicKey.trim()) {
        // Log failed registration
        await this.securityLogsService.logSecurityEvent({
          eventType: SecurityEventType.AUTH_REGISTER_FAILED,
          username,
          ipAddress,
          errorMessage: 'Public key is required',
        });
        throw new ConflictException('Public key is required');
      }

      // Hash password
      const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '10', 10);
      const passwordHash = await bcrypt.hash(password, saltRounds);

      // Create user with public key
      const user = await this.userService.create({
        username,
        passwordHash,
        publicKey: publicKey.trim(),
      });

      // Log successful registration
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.AUTH_REGISTER_SUCCESS,
        userId: user._id.toString(),
        username: user.username,
        ipAddress,
      });

      // Generate JWT token
      const payload: JwtPayload = {
        sub: user._id.toString(),
        username: user.username,
      };
      const token = this.jwtService.sign(payload);

      return {
        userId: user._id.toString(),
        username: user.username,
        token,
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      // Log unexpected errors
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.AUTH_REGISTER_FAILED,
        username,
        ipAddress,
        errorMessage: error.message,
      });
      throw error;
    }
  }

  async login(loginDto: LoginDto, ipAddress?: string) {
    const { username, password } = loginDto;

    // Find user by username
    const user = await this.userService.findByUsername(username);
    if (!user) {
      // Log failed login attempt
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.AUTH_LOGIN_FAILED,
        username,
        ipAddress,
        errorMessage: 'Invalid credentials',
      });
      // Use generic error message to prevent username enumeration
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      // Log failed login attempt
      await this.securityLogsService.logSecurityEvent({
        eventType: SecurityEventType.AUTH_LOGIN_FAILED,
        userId: user._id.toString(),
        username: user.username,
        ipAddress,
        errorMessage: 'Invalid credentials',
      });
      // Use generic error message to prevent username enumeration
      throw new UnauthorizedException('Invalid credentials');
    }

    // Log successful login
    await this.securityLogsService.logSecurityEvent({
      eventType: SecurityEventType.AUTH_LOGIN_SUCCESS,
      userId: user._id.toString(),
      username: user.username,
      ipAddress,
    });

    // Generate JWT token
    const payload: JwtPayload = {
      sub: user._id.toString(),
      username: user.username,
    };
    const token = this.jwtService.sign(payload);

    return {
      userId: user._id.toString(),
      username: user.username,
      token,
    };
  }
}
