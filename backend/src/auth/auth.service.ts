import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { Profile } from 'src/common/types/profile.type';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { hashPassword } from 'src/common/utils/hashing';

@Injectable()
export class AuthService {
  constructor(
    private prismaService: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prismaService.user.findUnique({
      where: {
        email: email,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!user) throw new UnauthorizedException('Không tìm thấy người dùng');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Mật khẩu không đúng');

    const payload = { sub: user.id, email: user.email, role: user.role?.name };
    const accessToken = this.jwtService.sign(payload);

    return { accessToken };
  }

  async update(user: Profile, updateProfileDto: UpdateProfileDto) {
    const findUser = await this.prismaService.user.findUnique({
      where: {
        id: user.id,
        deletedAt: null,
      },
    });

    if (!findUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    try {
      return await this.prismaService.user.update({
        where: { id: user.id },
        data: {
          ...updateProfileDto,
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,

          role: {
            select: {
              name: true,
            },
          },
        },
      });
    } catch (error) {
      throw new NotFoundException('Something went wrong');
    }
  }

  async changePassword(user: Profile, changePasswordDto: ChangePasswordDto) {
    const findUser = await this.prismaService.user.findUnique({
      where: {
        id: user.id,
        deletedAt: null,
      },
    });

    if (!findUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    let isMatch = await bcrypt.compare(
      changePasswordDto.currentPassword,
      findUser.password,
    );
    if (!isMatch)
      throw new UnauthorizedException('Mật khẩu hiện tại không đúng');

    isMatch = await bcrypt.compare(
      changePasswordDto.newPassword,
      findUser.password,
    );
    if (isMatch)
      throw new UnauthorizedException(
        'Mật khẩu mới không được giống mật khẩu cũ',
      );

    try {
      return await this.prismaService.user.update({
        where: { id: user.id },
        data: {
          password: hashPassword(changePasswordDto.newPassword),
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,

          role: {
            select: {
              name: true,
            },
          },
        },
      });
    } catch (error) {
      throw new NotFoundException('Something went wrong');
    }
  }
}
