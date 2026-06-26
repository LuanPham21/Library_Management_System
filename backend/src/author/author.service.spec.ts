import { Test, TestingModule } from '@nestjs/testing';

import { AuthorService } from './author.service';
import { prismaMock } from 'src/test/prisma-mock';
import { PrismaService } from '../../src/prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('AuthorService', () => {
  let service: AuthorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthorService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<AuthorService>(AuthorService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an author', async () => {
      const dto = { name: 'Robert C. Martin' };
      const expected = { id: 'author-1', name: 'Robert C. Martin' };

      prismaMock.author.create.mockResolvedValue(expected);

      const result = await service.create(dto);

      expect(prismaMock.author.create).toHaveBeenCalledWith({
        data: dto,
        select: { id: true, name: true },
      });
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should return paginated authors with bookCount', async () => {
      prismaMock.author.findMany.mockResolvedValue([
        {
          id: 'author-1',
          name: 'Robert C. Martin',
          createdAt: new Date(),
          _count: { book: 3 },
        },
      ]);
      prismaMock.author.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].bookCount).toBe(3);
      expect(result.meta).toEqual({
        page: 1,
        pageSize: 10,
        total: 1,
        totalPages: 1,
      });
    });

    it('should apply search filter when search param is provided', async () => {
      prismaMock.author.findMany.mockResolvedValue([]);
      prismaMock.author.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10, search: 'martin' });

      expect(prismaMock.author.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              {
                name: { contains: 'martin', mode: 'insensitive' },
              },
            ],
          }),
        }),
      );
    });

    it('should calculate correct skip for pagination', async () => {
      prismaMock.author.findMany.mockResolvedValue([]);
      prismaMock.author.count.mockResolvedValue(0);

      await service.findAll({ page: 3, pageSize: 10 });

      expect(prismaMock.author.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      );
    });
  });

  describe('findOne', () => {
    it('should return author detail with bookCount', async () => {
      prismaMock.author.findUniqueOrThrow.mockResolvedValue({
        id: 'author-1',
        name: 'Robert C. Martin',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        _count: { book: 2 },
      });

      const result = await service.findOne('author-1');

      expect(result.bookCount).toBe(2);
      expect(result.id).toBe('author-1');
    });

    it('should throw NotFoundException when author not found', async () => {
      prismaMock.author.findUniqueOrThrow.mockRejectedValue(
        new Error('Not found'),
      );

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update author successfully', async () => {
      prismaMock.author.findUnique.mockResolvedValue({
        id: 'author-1',
        name: 'Old Name',
      });
      const updated = { id: 'author-1', name: 'New Name' };
      prismaMock.author.update.mockResolvedValue(updated);

      const result = await service.update('author-1', { name: 'New Name' });

      expect(prismaMock.author.findUnique).toHaveBeenCalledWith({
        where: { id: 'author-1', deletedAt: null },
      });
      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException when author does not exist', async () => {
      prismaMock.author.findUnique.mockResolvedValue(null);

      await expect(
        service.update('nonexistent', { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.author.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.author.findUnique.mockResolvedValue({ id: 'author-1' });
      prismaMock.author.update.mockRejectedValue(new Error('DB error'));

      await expect(
        service.update('author-1', { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft-delete author when no books are linked', async () => {
      prismaMock.author.findUnique.mockResolvedValue({ id: 'author-1' });
      prismaMock.book.count.mockResolvedValue(0);
      prismaMock.author.update.mockResolvedValue({
        id: 'author-1',
        deletedAt: new Date(),
      });

      const result = await service.remove('author-1');

      expect(prismaMock.author.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'author-1' },
          data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }),
      );
      expect(result.deletedAt).toBeDefined();
    });

    it('should throw NotFoundException when author does not exist', async () => {
      prismaMock.author.findUnique.mockResolvedValue(null);

      await expect(service.remove('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when author has linked books', async () => {
      prismaMock.author.findUnique.mockResolvedValue({ id: 'author-1' });
      prismaMock.book.count.mockResolvedValue(3);

      await expect(service.remove('author-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(prismaMock.author.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.author.findUnique.mockResolvedValue({ id: 'author-1' });
      prismaMock.book.count.mockResolvedValue(0);
      prismaMock.author.update.mockRejectedValue(new Error('DB error'));

      await expect(service.remove('author-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
