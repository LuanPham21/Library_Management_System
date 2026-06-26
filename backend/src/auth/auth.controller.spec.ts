import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { prismaMock } from '../../src/test/prisma-mock';
import { Profile } from 'src/common/types/profile.type';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const jwtServiceMock = {
    sign: jest.fn(),
  };

  const mockProfile: Profile = {
    id: 'user-1',
    email: 'admin@gmail.com',
    name: 'Admin',
  } as Profile;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtServiceMock },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should call authService.login with email and password from dto', async () => {
      const dto = { email: 'admin@gmail.com', password: '123456' };
      const expectedResult = { accessToken: 'mock-token' };

      jest.spyOn(authService, 'login').mockResolvedValue(expectedResult);

      const result = await controller.login(dto);

      expect(authService.login).toHaveBeenCalledWith(dto.email, dto.password);
      expect(authService.login).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expectedResult);
    });

    it('should propagate error from authService.login', async () => {
      const dto = { email: 'wrong@gmail.com', password: 'wrong' };

      jest
        .spyOn(authService, 'login')
        .mockRejectedValue(new Error('Unauthorized'));

      await expect(controller.login(dto)).rejects.toThrow('Unauthorized');
    });
  });

  describe('getProfile', () => {
    it('should return the current user from @CurrentUser decorator', () => {
      const result = controller.getProfile(mockProfile);

      expect(result).toEqual(mockProfile);
    });
  });

  describe('update (profile)', () => {
    it('should call authService.update with current user and dto', async () => {
      const dto = { name: 'New Name' };
      const expectedResult = { ...mockProfile, name: 'New Name' };

      jest
        .spyOn(authService, 'update')
        .mockResolvedValue(expectedResult as any);

      const result = await controller.update(mockProfile, dto);

      expect(authService.update).toHaveBeenCalledWith(mockProfile, dto);
      expect(authService.update).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('changePassword', () => {
    it('should call authService.changePassword with current user and dto', async () => {
      const dto = {
        currentPassword: 'abc123',
        newPassword: 'xyz456',
      };
      const expectedResult = { ...mockProfile };

      jest
        .spyOn(authService, 'changePassword')
        .mockResolvedValue(expectedResult as any);

      const result = await controller.changePassword(mockProfile, dto);

      expect(authService.changePassword).toHaveBeenCalledWith(mockProfile, dto);
      expect(authService.changePassword).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expectedResult);
    });

    it('should propagate UnauthorizedException from service', async () => {
      const dto = { currentPassword: 'wrong', newPassword: 'xyz456' };

      jest
        .spyOn(authService, 'changePassword')
        .mockRejectedValue(new Error('Mật khẩu hiện tại không đúng'));

      await expect(controller.changePassword(mockProfile, dto)).rejects.toThrow(
        'Mật khẩu hiện tại không đúng',
      );
    });
  });
});
