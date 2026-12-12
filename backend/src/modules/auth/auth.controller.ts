import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './auth.dto';
import { CurrentUser, Public } from './auth.decorators';
import { AuthUser } from './auth.types';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Public() @Post('login') @ApiOperation({ summary: 'Devuelve un JWT (Authorization: Bearer ...)' })
  login(@Body() dto: LoginDto) { return this.service.login(dto.email, dto.password); }

  @Get('me') @ApiBearerAuth() me(@CurrentUser() user: AuthUser) { return user; }
}
