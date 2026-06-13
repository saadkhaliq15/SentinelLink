import { Body, Controller, HttpCode, HttpStatus, Post, Request, Ip } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto, @Request() req: any, @Ip() ip: string) {
    return this.authService.register(registerDto, ip || req.ip);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto, @Request() req: any, @Ip() ip: string) {
    return this.authService.login(loginDto, ip || req.ip);
  }
}
