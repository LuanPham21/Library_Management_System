import { Body, Controller, Get, Patch, Post } from '@nestjs/common';

import { LoginDto } from './dto/login.dto';
import { Public } from './guards/jwt.guard';
import { AuthService } from './auth.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import type { Profile } from 'src/common/types/profile.type';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Get('profile')
  getProfile(@CurrentUser() user: Profile) {
    return user;
  }

  @Patch('profile')
  update(
    @CurrentUser() user: Profile,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.authService.update(user, updateProfileDto);
  }

  @Patch('change-password')
  changePassword(
    @CurrentUser() user: Profile,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user, changePasswordDto);
  }
}
