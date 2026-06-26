import { Test, TestingModule } from '@nestjs/testing';

import { UserService } from './user.service';
import { prismaMock } from 'src/test/prisma-mock';
import { PrismaService } from '../../src/prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';

jest.mock('src/common/utils/hashing', () => ({
  hashPassword: jest.fn((pwd: string) => `hashed-${pwd}`),
}));

describe('UserService', () => {
  let service: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should hash password before creating user', async () => {
      const dto = {
        name: 'New User',
        email: 'new@gmail.com',
        password: 'plain123',
      };
      prismaMock.user.create.mockResolvedValue({
        id: 'user-1',
        ...dto,
      });

      await service.create(dto);

      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: {
          ...dto,
          password: 'hashed-plain123',
        },
        select: expect.any(Object),
      });
    });

    it('should never expose raw password field in select', async () => {
      prismaMock.user.create.mockResolvedValue({ id: 'user-1' });

      await service.create({
        name: 'New User',
        email: 'new@gmail.com',
        password: 'plain123',
      });

      const callArg = prismaMock.user.create.mock.calls[0][0];
      expect(callArg.select.password).toBeUndefined();
    });
  });

  describe('findAll', () => {
    it('should return paginated users with role and borrowRecordCount', async () => {
      prismaMock.user.findMany.mockResolvedValue([
        {
          id: 'user-1',
          name: 'User A',
          email: 'a@gmail.com',
          createdAt: new Date(),
          roleId: 'role-1',
          role: { id: 'role-1', name: 'Admin' },
          _count: { borrowRecords: 3 },
        },
      ]);
      prismaMock.user.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data[0].borrowRecordCount).toBe(3);
      expect(result.data[0].role).toEqual({ id: 'role-1', name: 'Admin' });
    });

    it('should exclude Overdue records from borrowRecordCount', async () => {
      prismaMock.user.findMany.mockResolvedValue([]);
      prismaMock.user.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10 });

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            _count: {
              select: {
                borrowRecords: {
                  where: { status: { not: BorrowStatus.Overdue } },
                },
              },
            },
          }),
        }),
      );
    });

    it('should apply search filter on name', async () => {
      prismaMock.user.findMany.mockResolvedValue([]);
      prismaMock.user.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10, search: 'john' });

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ name: { contains: 'john', mode: 'insensitive' } }],
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return user detail with role and borrowRecordCount', async () => {
      prismaMock.user.findUniqueOrThrow.mockResolvedValue({
        id: 'user-1',
        name: 'User A',
        email: 'a@gmail.com',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        roleId: 'role-1',
        role: { id: 'role-1', name: 'Admin' },
        _count: { borrowRecords: 5 },
      });

      const result = await service.findOne('user-1');

      expect(result.borrowRecordCount).toBe(5);
    });

    it('should throw NotFoundException when user not found', async () => {
      prismaMock.user.findUniqueOrThrow.mockRejectedValue(
        new Error('Not found'),
      );

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findUserByRoleId', () => {
    it('should filter users by roleId', async () => {
      prismaMock.user.findMany.mockResolvedValue([]);
      prismaMock.user.count.mockResolvedValue(0);

      await service.findUserByRoleId('role-1', { page: 1, pageSize: 10 });

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ roleId: 'role-1' }),
        }),
      );
    });
  });

  describe('update', () => {
    it('should update user without re-hashing password if not provided', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.user.update.mockResolvedValue({
        id: 'user-1',
        name: 'Updated Name',
      });

      await service.update('user-1', { name: 'Updated Name' });

      const callArg = prismaMock.user.update.mock.calls[0][0];
      expect(callArg.data.password).toBeUndefined();
    });

    it('should hash password when password is provided', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.user.update.mockResolvedValue({ id: 'user-1' });

      await service.update('user-1', { password: 'newPlainPwd' });

      const callArg = prismaMock.user.update.mock.calls[0][0];
      expect(callArg.data.password).toBe('hashed-newPlainPwd');
    });

    it('should throw NotFoundException when user does not exist', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        service.update('nonexistent', { name: 'New' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.user.update.mockRejectedValue(new Error('DB error'));

      await expect(service.update('user-1', { name: 'New' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when user does not exist', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.remove('user-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when user is currently borrowing a book', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.borrowRecord.findFirst.mockResolvedValue({
        id: 'borrow-1',
        userId: 'user-1',
        status: BorrowStatus.BORROWED,
      });

      await expect(service.remove('user-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('should soft-delete user when not currently borrowing', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.borrowRecord.findFirst.mockResolvedValue(null);
      prismaMock.user.update.mockResolvedValue({
        id: 'user-1',
        deletedAt: new Date(),
      });

      const result = await service.remove('user-1');

      expect(result.deletedAt).toBeDefined();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.borrowRecord.findFirst.mockResolvedValue(null);
      prismaMock.user.update.mockRejectedValue(new Error('DB error'));

      await expect(service.remove('user-1')).rejects.toThrow(NotFoundException);
    });
  });
});
