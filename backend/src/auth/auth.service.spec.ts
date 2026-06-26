import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { prismaMock } from '../test/prisma-mock';
import { Profile } from 'src/common/types/profile.type';
import { PrismaService } from '../prisma/prisma.service';

jest.mock('bcrypt');
jest.mock('src/common/utils/hashing', () => ({
  hashPassword: jest.fn((pwd: string) => `hashed-${pwd}`),
}));

describe('AuthService', () => {
  let service: AuthService;

  const jwtServiceMock = {
    sign: jest.fn(),
  };

  const mockUser = {
    id: 'user-1',
    email: 'admin@gmail.com',
    name: 'Admin',
    password: 'abc`12',
    role: { id: 'role-1', name: 'Adminatrator' },
  };

  const mockProfile: Profile = {
    id: 'user-1',
    email: 'admin@gmail.com',
    name: 'Admin',
  } as Profile;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtServiceMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should login successfully and include role in JWT payload', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtServiceMock.sign.mockReturnValue('access-token');

      const result = await service.login('admin@gmail.com', '123456');

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'admin@gmail.com', deletedAt: null },
        select: expect.objectContaining({
          id: true,
          email: true,
          name: true,
          password: true,
          role: { select: { name: true } },
        }),
      });

      expect(bcrypt.compare).toHaveBeenCalledWith('123456', 'abc`12');

      // ── Quan trọng: đảm bảo role được nhúng vào JWT payload ──
      expect(jwtServiceMock.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
        role: mockUser.role.name,
      });

      expect(result).toEqual({ accessToken: 'access-token' });
    });

    it('should throw UnauthorizedException when user not found', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.login('wrong@gmail.com', '123456')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when password is wrong', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login('admin@gmail.com', 'wrong-password'),
      ).rejects.toThrow(UnauthorizedException);

      expect(jwtServiceMock.sign).not.toHaveBeenCalled();
    });

    it('should handle user with no role gracefully', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUser,
        role: null,
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtServiceMock.sign.mockReturnValue('access-token');

      await service.login('admin@gmail.com', '123456');

      expect(jwtServiceMock.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
        role: undefined,
      });
    });
  });

  describe('update (profile)', () => {
    it('should update profile name successfully', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      const updated = { ...mockUser, name: 'New Name' };

      prismaMock.user.update.mockResolvedValue(updated);

      const result = await service.update(mockProfile, { name: 'New Name' });

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockProfile.id, deletedAt: null },
      });

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: mockProfile.id },
        data: { name: 'New Name' },
        select: expect.objectContaining({ id: true, name: true }),
      });

      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException when user does not exist', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        service.update(mockProfile, { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.user.update.mockRejectedValue(new Error('DB error'));

      await expect(
        service.update(mockProfile, { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('changePassword', () => {
    const changePasswordDto = {
      currentPassword: 'oldPassword123',
      newPassword: 'newPassword456',
    };

    it('should change password successfully', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);

      prismaMock.user.update.mockResolvedValue(mockUser);

      const result = await service.changePassword(
        mockProfile,
        changePasswordDto,
      );

      expect(bcrypt.compare).toHaveBeenNthCalledWith(
        1,
        changePasswordDto.currentPassword,
        mockUser.password,
      );
      expect(bcrypt.compare).toHaveBeenNthCalledWith(
        2,
        changePasswordDto.newPassword,
        mockUser.password,
      );

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: mockProfile.id },
        data: { password: `hashed-${changePasswordDto.newPassword}` },
        select: expect.any(Object),
      });

      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when user does not exist', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        service.changePassword(mockProfile, changePasswordDto),
      ).rejects.toThrow(NotFoundException);

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when current password is wrong', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false); // current password sai

      await expect(
        service.changePassword(mockProfile, changePasswordDto),
      ).rejects.toThrow(UnauthorizedException);

      // Chỉ check current password 1 lần, không đi tiếp đến check new password
      expect(bcrypt.compare).toHaveBeenCalledTimes(1);
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when new password equals old password', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      // current password đúng, new password lại giống cũ
      (bcrypt.compare as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(true);

      await expect(
        service.changePassword(mockProfile, changePasswordDto),
      ).rejects.toThrow(UnauthorizedException);

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
      prismaMock.user.update.mockRejectedValue(new Error('DB error'));

      await expect(
        service.changePassword(mockProfile, changePasswordDto),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
