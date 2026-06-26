import { Test, TestingModule } from '@nestjs/testing';

import { UserService } from './user.service';
import { prismaMock } from 'src/test/prisma-mock';
import { UserController } from './user.controller';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('UserController', () => {
  let controller: UserController;
  let userService: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        UserService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<UserController>(UserController);
    userService = module.get<UserService>(UserService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call userService.create with dto', async () => {
      const dto = {
        name: 'New User',
        email: 'new@gmail.com',
        password: '123456',
      };
      const expected = { id: 'user-1', ...dto };

      jest.spyOn(userService, 'create').mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(userService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should call userService.findAll with query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest.spyOn(userService, 'findAll').mockResolvedValue(expected as any);

      const result = await controller.findAll(query);

      expect(userService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('should call userService.findOne with id', async () => {
      const expected = { id: 'user-1', name: 'User A' };

      jest.spyOn(userService, 'findOne').mockResolvedValue(expected as any);

      const result = await controller.findOne('user-1');

      expect(userService.findOne).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(expected);
    });
  });

  describe('findUserByRoleId', () => {
    it('should call userService.findUserByRoleId with id and query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = { data: [], meta: {} };

      jest
        .spyOn(userService, 'findUserByRoleId')
        .mockResolvedValue(expected as any);

      const result = await controller.findUserByRoleId('role-1', query);

      expect(userService.findUserByRoleId).toHaveBeenCalledWith(
        'role-1',
        query,
      );
      expect(result).toEqual(expected);
    });
  });

  describe('update', () => {
    it('should call userService.update with id and dto', async () => {
      const dto = { name: 'Updated Name' };
      const expected = { id: 'user-1', name: 'Updated Name' };

      jest.spyOn(userService, 'update').mockResolvedValue(expected as any);

      const result = await controller.update('user-1', dto);

      expect(userService.update).toHaveBeenCalledWith('user-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should call userService.remove with id', async () => {
      const expected = { id: 'user-1', deletedAt: new Date() };

      jest.spyOn(userService, 'remove').mockResolvedValue(expected as any);

      const result = await controller.remove('user-1');

      expect(userService.remove).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when user is borrowing a book', async () => {
      jest
        .spyOn(userService, 'remove')
        .mockRejectedValue(
          new Error('Không thể xoá người dùng đang được sách'),
        );

      await expect(controller.remove('user-1')).rejects.toThrow(
        'Không thể xoá người dùng đang được sách',
      );
    });
  });
});
