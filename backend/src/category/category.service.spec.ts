import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { prismaMock } from '../test/prisma-mock';
import { CategoryService } from './category.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CategoryService', () => {
  let service: CategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
  describe('create', () => {
    it('should create category', async () => {
      prismaMock.category.create.mockResolvedValue({
        id: 'cat-1',
        name: 'Programming',
      });

      const result = await service.create({ name: 'Programming' });

      expect(prismaMock.category.create).toHaveBeenCalledWith({
        data: { name: 'Programming' },
        select: { id: true, name: true },
      });
      expect(result.name).toBe('Programming');
    });
  });

  describe('findAll', () => {
    it('should return paginated categories with bookCount', async () => {
      prismaMock.category.findMany.mockResolvedValue([
        {
          id: 'cat-1',
          name: 'Programming',
          createdAt: new Date(),
          _count: { book: 7 },
        },
      ]);
      prismaMock.category.count.mockResolvedValue(1);

      const result = await service.findAll({
        page: 1,
        pageSize: 10,
        search: 'prog',
      });

      expect(result.meta.total).toBe(1);
      expect(result.data[0].bookCount).toBe(7);
    });

    it('should apply search filter on name', async () => {
      prismaMock.category.findMany.mockResolvedValue([]);
      prismaMock.category.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10, search: 'prog' });

      expect(prismaMock.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ name: { contains: 'prog', mode: 'insensitive' } }],
          }),
        }),
      );
    });

    it('should only count books that are not soft-deleted', async () => {
      prismaMock.category.findMany.mockResolvedValue([]);
      prismaMock.category.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10 });

      expect(prismaMock.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            _count: { select: { book: { where: { deletedAt: null } } } },
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return category detail with bookCount', async () => {
      prismaMock.category.findUniqueOrThrow.mockResolvedValue({
        id: 'cat-1',
        name: 'Programming',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        _count: { book: 5 },
      });

      const result = await service.findOne('cat-1');

      expect(result.bookCount).toBe(5);
      expect(result.id).toBe('cat-1');
    });

    it('should throw NotFoundException when category not found', async () => {
      prismaMock.category.findUniqueOrThrow.mockRejectedValue(
        new Error('Not found'),
      );

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update category successfully', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat-1',
        name: 'Old Name',
      });
      const updated = { id: 'cat-1', name: 'New Name' };
      prismaMock.category.update.mockResolvedValue(updated);

      const result = await service.update('cat-1', { name: 'New Name' });

      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException if category not found', async () => {
      prismaMock.category.findUnique.mockResolvedValue(null);

      await expect(
        service.update('cat-1', { name: 'New' } as any),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.category.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.category.findUnique.mockResolvedValue({ id: 'cat-1' });
      prismaMock.category.update.mockRejectedValue(new Error('DB error'));

      await expect(service.update('cat-1', { name: 'New' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when category not found', async () => {
      prismaMock.category.findUnique.mockResolvedValue(null);

      await expect(service.remove('cat-1')).rejects.toThrow(NotFoundException);
    });

    it('should not delete category if books exist', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat-1',
        name: 'Programming',
      });
      prismaMock.book.count.mockResolvedValue(2);

      await expect(service.remove('cat-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(prismaMock.category.update).not.toHaveBeenCalled();
    });

    it('should soft-delete category when no books are linked', async () => {
      prismaMock.category.findUnique.mockResolvedValue({
        id: 'cat-1',
        name: 'Programming',
      });
      prismaMock.book.count.mockResolvedValue(0);
      prismaMock.category.update.mockResolvedValue({
        id: 'cat-1',
        deletedAt: new Date(),
      });

      const result = await service.remove('cat-1');

      expect(prismaMock.category.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cat-1' },
          data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }),
      );
      expect(result.deletedAt).toBeDefined();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.category.findUnique.mockResolvedValue({ id: 'cat-1' });
      prismaMock.book.count.mockResolvedValue(0);
      prismaMock.category.update.mockRejectedValue(new Error('DB error'));

      await expect(service.remove('cat-1')).rejects.toThrow(NotFoundException);
    });
  });
});
