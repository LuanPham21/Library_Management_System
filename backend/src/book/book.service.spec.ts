import { BorrowStatus } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { BookService } from './book.service';
import { prismaMock } from '../test/prisma-mock';
import { PrismaService } from './../../src/prisma/prisma.service';

describe('BookService', () => {
  let service: BookService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<BookService>(BookService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a book', async () => {
      prismaMock.book.create.mockResolvedValue({
        id: 'book-1',
        title: 'Clean Code',
      });

      const result = await service.create({
        title: 'Clean Code',
        description: 'A book about coding',
        quantity: 5,
        authorId: 'author-1',
        categoryId: 'category-1',
      });

      expect(prismaMock.book.create).toHaveBeenCalled();
      expect(result).toEqual({ id: 'book-1', title: 'Clean Code' });
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  describe('findAll', () => {
    it('should return paginated books with borrowRecordCount', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'book-1',
          title: 'Clean Code',
          description: null,
          createdAt: new Date(),
          quantity: 3,
          authorId: 'author-1',
          categoryId: 'cat-1',
          author: { id: 'author-1', name: 'Robert C. Martin' },
          category: { id: 'cat-1', name: 'Programming' },
          _count: { borrowRecords: 4 },
        },
      ]);
      prismaMock.book.count.mockResolvedValue(1);

      const result = await service.findAll({
        page: 1,
        pageSize: 10,
        search: 'clean',
      });

      expect(result.meta.total).toBe(1);
      expect(result.data[0].title).toBe('Clean Code');
      expect(result.data[0].borrowRecordCount).toBe(4);
    });

    it('should filter borrow record count excluding Overdue status', async () => {
      prismaMock.book.findMany.mockResolvedValue([]);
      prismaMock.book.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10 });

      expect(prismaMock.book.findMany).toHaveBeenCalledWith(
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

    it('should search across title, author name, and category name', async () => {
      const searchText = 'clean';
      prismaMock.book.findMany.mockResolvedValue([]);
      prismaMock.book.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10, search: searchText });

      const callArg = prismaMock.book.findMany.mock.calls[0][0];
      expect(callArg.where.OR).toEqual([
        { title: { contains: searchText, mode: 'insensitive' } },
        { author: { name: { contains: searchText, mode: 'insensitive' } } },
        { category: { name: { contains: searchText, mode: 'insensitive' } } },
      ]);
    });
  });

  describe('findOne', () => {
    it('should return book detail with author and category', async () => {
      const expected = {
        id: 'book-1',
        title: 'Clean Code',
        author: { id: 'author-1', name: 'Robert C. Martin' },
        category: { id: 'cat-1', name: 'Programming' },
      };
      prismaMock.book.findUniqueOrThrow.mockResolvedValue(expected);

      const result = await service.findOne('book-1');

      expect(result).toEqual(expected);
    });

    it('should throw NotFoundException when book not found', async () => {
      prismaMock.book.findUniqueOrThrow.mockRejectedValue(
        new Error('Not found'),
      );

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  describe('findBookByAuthorId', () => {
    it('should return books filtered by authorId', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'book-1',
          title: 'Clean Code',
          createdAt: new Date(),
          quantity: 3,
          _count: { borrowRecords: 2 },
        },
      ]);
      prismaMock.book.count.mockResolvedValue(1);

      const result = await service.findBookByAuthorId('author-1', {
        page: 1,
        pageSize: 10,
      });

      expect(prismaMock.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ authorId: 'author-1' }),
        }),
      );
      expect(result.data[0].borrowRecordCount).toBe(2);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  describe('findBookByCategoryId', () => {
    it('should return books filtered by categoryId', async () => {
      prismaMock.book.findMany.mockResolvedValue([]);
      prismaMock.book.count.mockResolvedValue(0);

      await service.findBookByCategoryId('cat-1', { page: 1, pageSize: 10 });

      expect(prismaMock.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ categoryId: 'cat-1' }),
        }),
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  describe('update', () => {
    it('should update book successfully', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1' });
      const updated = { id: 'book-1', title: 'Clean Code 2nd Edition' };
      prismaMock.book.update.mockResolvedValue(updated);

      const result = await service.update('book-1', {
        title: 'Clean Code 2nd Edition',
      });

      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException when book does not exist', async () => {
      prismaMock.book.findUnique.mockResolvedValue(null);

      await expect(
        service.update('nonexistent', { title: 'New' }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.book.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prismaMock.book.update.mockRejectedValue(new Error('DB error'));

      await expect(service.update('book-1', { title: 'New' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  describe('remove', () => {
    it('should throw NotFoundException when book not found', async () => {
      prismaMock.book.findUnique.mockResolvedValue(null);

      await expect(service.remove('book-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when book is currently borrowed', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prismaMock.borrowRecord.findFirst.mockResolvedValue({
        id: 'borrow-1',
        bookId: 'book-1',
        status: BorrowStatus.BORROWED,
      });

      await expect(service.remove('book-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(prismaMock.book.update).not.toHaveBeenCalled();
    });

    it('should soft-delete book when not currently borrowed', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prismaMock.borrowRecord.findFirst.mockResolvedValue(null); // không có ai mượn
      prismaMock.book.update.mockResolvedValue({
        id: 'book-1',
        deletedAt: new Date(),
      });

      const result = await service.remove('book-1');

      expect(prismaMock.book.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'book-1' },
          data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }),
      );
      expect(result.deletedAt).toBeDefined();
    });

    it('should throw NotFoundException when prisma update fails', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 'book-1' });
      prismaMock.borrowRecord.findFirst.mockResolvedValue(null);
      prismaMock.book.update.mockRejectedValue(new Error('DB error'));

      await expect(service.remove('book-1')).rejects.toThrow(NotFoundException);
    });
  });
});
