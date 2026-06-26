import { Test, TestingModule } from '@nestjs/testing';

import { RoleService } from './role.service';
import { prismaMock } from 'src/test/prisma-mock';
import { PrismaService } from '../../src/prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('RoleService', () => {
  let service: RoleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoleService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<RoleService>(RoleService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create role', async () => {
      prismaMock.role.create.mockResolvedValue({
        id: 'role-1',
        name: 'Admin',
      });

      const result = await service.create({ name: 'Admin' });

      expect(prismaMock.role.create).toHaveBeenCalledWith({
        data: { name: 'Admin' },
        select: { id: true, name: true },
      });
      expect(result.name).toBe('Admin');
    });
  });

  describe('findAll', () => {
    it('should return paginated roles with userCount', async () => {
      prismaMock.role.findMany.mockResolvedValue([
        {
          id: 'role-1',
          name: 'Admin',
          createdAt: new Date(),
          _count: { user: 4 },
        },
      ]);
      prismaMock.role.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data[0].userCount).toBe(4);
      expect(result.meta.total).toBe(1);
    });

    it('should only count users that are not soft-deleted', async () => {
      prismaMock.role.findMany.mockResolvedValue([]);
      prismaMock.role.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10 });

      expect(prismaMock.role.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            _count: { select: { user: { where: { deletedAt: null } } } },
          }),
        }),
      );
    });

    it('should apply search filter on name', async () => {
      prismaMock.role.findMany.mockResolvedValue([]);
      prismaMock.role.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10, search: 'admin' });

      expect(prismaMock.role.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ name: { contains: 'admin', mode: 'insensitive' } }],
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return role detail with userCount', async () => {
      prismaMock.role.findUniqueOrThrow.mockResolvedValue({
        id: 'role-1',
        name: 'Admin',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        _count: { user: 6 },
      });

      const result = await service.findOne('role-1');

      expect(result.userCount).toBe(6);
    });

    it('should throw NotFoundException when role not found', async () => {
      prismaMock.role.findUniqueOrThrow.mockRejectedValue(
        new Error('Not found'),
      );

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update role successfully', async () => {
      prismaMock.role.findUnique.mockResolvedValue({
        id: 'role-1',
        name: 'Old Name',
      });
      const updated = { id: 'role-1', name: 'New Name' };
      prismaMock.role.update.mockResolvedValue(updated);

      const result = await service.update('role-1', { name: 'New Name' });

      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException when role does not exist', async () => {
      prismaMock.role.findUnique.mockResolvedValue(null);

      await expect(
        service.update('nonexistent', { name: 'New' }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.role.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.role.findUnique.mockResolvedValue({ id: 'role-1' });
      prismaMock.role.update.mockRejectedValue(new Error('DB error'));

      await expect(service.update('role-1', { name: 'New' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when role does not exist', async () => {
      prismaMock.role.findUnique.mockResolvedValue(null);

      await expect(service.remove('role-1')).rejects.toThrow(NotFoundException);
    });

    it('should not delete role if users are still assigned to it', async () => {
      prismaMock.role.findUnique.mockResolvedValue({
        id: 'role-1',
        name: 'Admin',
      });
      prismaMock.user.count.mockResolvedValue(4);

      await expect(service.remove('role-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(prismaMock.role.update).not.toHaveBeenCalled();
    });

    it('should soft-delete role when no users are assigned', async () => {
      prismaMock.role.findUnique.mockResolvedValue({
        id: 'role-1',
        name: 'Admin',
      });
      prismaMock.user.count.mockResolvedValue(0);
      prismaMock.role.update.mockResolvedValue({
        id: 'role-1',
        deletedAt: new Date(),
        user: [],
      });

      const result = await service.remove('role-1');

      expect(prismaMock.role.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'role-1' },
          data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }),
      );
      expect(result.deletedAt).toBeDefined();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.role.findUnique.mockResolvedValue({ id: 'role-1' });
      prismaMock.user.count.mockResolvedValue(0);
      prismaMock.role.update.mockRejectedValue(new Error('DB error'));

      await expect(service.remove('role-1')).rejects.toThrow(NotFoundException);
    });
  });
});
