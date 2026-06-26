import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';

import { prismaMock } from '../test/prisma-mock';
import { BorrowRecordService } from './borrow-record.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('BorrowRecordService', () => {
  let service: BorrowRecordService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BorrowRecordService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<BorrowRecordService>(BorrowRecordService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create borrow record and decrement book quantity', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'book-1',
        quantity: 2,
      });

      prismaMock.$transaction.mockImplementation(
        (cb: (tx: unknown) => unknown) =>
          cb({
            borrowRecord: {
              create: jest.fn().mockResolvedValue({
                id: 'borrow-1',
                status: BorrowStatus.BORROWED,
              }),
            },
            book: {
              update: jest.fn().mockResolvedValue({ id: 'book-1' }),
            },
          }),
      );

      const result = await service.create({
        userId: 'user-1',
        bookId: 'book-1',
        dueDate: new Date('2026-06-10').toDateString(),
      });

      expect(prismaMock.book.findUnique).toHaveBeenCalled();
      expect(prismaMock.$transaction).toHaveBeenCalled();
      expect(result.status).toBe(BorrowStatus.BORROWED);
    });

    it('should throw NotFoundException if book not found', async () => {
      prismaMock.book.findUnique.mockResolvedValue(null);

      await expect(
        service.create({
          userId: 'user-1',
          bookId: 'book-1',
          dueDate: new Date().toDateString(),
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if book out of stock', async () => {
      prismaMock.book.findUnique.mockResolvedValue({
        id: 'book-1',
        quantity: 0,
      });

      await expect(
        service.create({
          userId: 'user-1',
          bookId: 'book-1',
          dueDate: new Date().toDateString(),
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated records with totalOverDue count', async () => {
      prismaMock.borrowRecord.findMany.mockResolvedValue([
        {
          id: 'borrow-1',
          borrowDate: new Date(),
          dueDate: new Date('2099-01-01'),
          status: BorrowStatus.BORROWED,
          bookId: 'book-1',
          userId: 'user-1',
          returnDate: null,
          user: { id: 'user-1', name: 'User A' },
          book: { id: 'book-1', title: 'Clean Code' },
        },
      ]);

      prismaMock.borrowRecord.count
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(0);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.meta.total).toBe(1);
      expect(result.meta.totalOverDue).toBe(0);
      expect(result.data[0].status).toBe(BorrowStatus.BORROWED);
    });

    it('should recompute status to Overdue when dueDate has passed', async () => {
      const pastDate = new Date('2020-01-01');

      prismaMock.borrowRecord.findMany.mockResolvedValue([
        {
          id: 'borrow-1',
          borrowDate: new Date('2019-12-01'),
          dueDate: pastDate,
          status: BorrowStatus.BORROWED,
          bookId: 'book-1',
          userId: 'user-1',
          returnDate: null,
          user: { id: 'user-1', name: 'User A' },
          book: { id: 'book-1', title: 'Clean Code' },
        },
      ]);
      prismaMock.borrowRecord.count
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data[0].status).toBe(BorrowStatus.Overdue);
    });

    it('should search across id, user name, user email, and book title', async () => {
      prismaMock.borrowRecord.findMany.mockResolvedValue([]);
      prismaMock.borrowRecord.count.mockResolvedValue(0);

      await service.findAll({ page: 1, pageSize: 10, search: 'clean' });

      const callArg = prismaMock.borrowRecord.findMany.mock.calls[0][0];
      expect(callArg.where.OR).toEqual([
        { id: { contains: 'clean', mode: 'insensitive' } },
        { user: { is: { name: { contains: 'clean', mode: 'insensitive' } } } },
        { user: { is: { email: { contains: 'clean', mode: 'insensitive' } } } },
        { book: { is: { title: { contains: 'clean', mode: 'insensitive' } } } },
      ]);
    });

    it('should filter by status using buildStatusWhere', async () => {
      prismaMock.borrowRecord.findMany.mockResolvedValue([]);
      prismaMock.borrowRecord.count.mockResolvedValue(0);

      await service.findAll({
        page: 1,
        pageSize: 10,
        status: BorrowStatus.Overdue,
      });

      const callArg = prismaMock.borrowRecord.findMany.mock.calls[0][0];

      expect(callArg.where.status).toBe(BorrowStatus.BORROWED);
      expect(callArg.where.dueDate).toEqual({ lt: expect.any(Date) });
    });
  });

  describe('findOne', () => {
    it('should find one borrow record and recompute status', async () => {
      prismaMock.borrowRecord.findUniqueOrThrow.mockResolvedValue({
        id: 'borrow-1',
        user: { id: 'user-1', name: 'User A' },
        book: { id: 'book-1', title: 'Clean Code' },
        borrowDate: new Date(),
        dueDate: new Date('2099-01-01'),
        updatedAt: new Date(),
        returnDate: null,
        status: BorrowStatus.BORROWED,
        bookId: 'book-1',
        userId: 'user-1',
      });

      const result = await service.findOne('borrow-1');

      expect(result.id).toBe('borrow-1');
      expect(result.book.title).toBe('Clean Code');
      expect(result.status).toBe(BorrowStatus.BORROWED);
    });

    it('should throw NotFoundException when record does not exist', async () => {
      prismaMock.borrowRecord.findUniqueOrThrow.mockRejectedValue(
        new Error('Not found'),
      );

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findBorrowRecordByBookId', () => {
    it('should filter records by bookId', async () => {
      prismaMock.borrowRecord.findMany.mockResolvedValue([]);
      prismaMock.borrowRecord.count.mockResolvedValue(0);

      await service.findBorrowRecordByBookId('book-1', {
        page: 1,
        pageSize: 10,
      });

      const callArg = prismaMock.borrowRecord.findMany.mock.calls[0][0];
      expect(callArg.where.bookId).toBe('book-1');
    });
  });

  describe('findBorrowRecordByUserId', () => {
    it('should filter records by userId', async () => {
      prismaMock.borrowRecord.findMany.mockResolvedValue([]);
      prismaMock.borrowRecord.count.mockResolvedValue(0);

      await service.findBorrowRecordByUserId('user-1', {
        page: 1,
        pageSize: 10,
      });

      const callArg = prismaMock.borrowRecord.findMany.mock.calls[0][0];
      expect(callArg.where.userId).toBe('user-1');
    });
  });

  describe('update', () => {
    it('should mark as Returned and increment book quantity', async () => {
      prismaMock.borrowRecord.findUnique.mockResolvedValue({
        id: 'borrow-1',
        bookId: 'book-1',
        status: BorrowStatus.BORROWED,
      });

      prismaMock.$transaction.mockImplementation(
        (cb: (tx: unknown) => unknown) =>
          cb({
            book: {
              update: jest.fn().mockResolvedValue({ id: 'book-1' }),
            },
          }),
      );

      prismaMock.borrowRecord.update.mockResolvedValue({
        id: 'borrow-1',
        status: BorrowStatus.Returned,
        user: { name: 'User A' },
        book: { title: 'Clean Code' },
      });

      const result = await service.update('borrow-1', {
        status: BorrowStatus.Returned,
      });

      expect(prismaMock.$transaction).toHaveBeenCalled();
      expect(result.status).toBe(BorrowStatus.Returned);
    });

    it('should throw NotFoundException when record does not exist', async () => {
      prismaMock.borrowRecord.findUnique.mockResolvedValue(null);

      await expect(
        service.update('nonexistent', { status: BorrowStatus.Returned }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when record is already returned', async () => {
      prismaMock.borrowRecord.findUnique.mockResolvedValue({
        id: 'borrow-1',
        bookId: 'book-1',
        status: BorrowStatus.Returned,
      });

      await expect(
        service.update('borrow-1', { status: BorrowStatus.Returned }),
      ).rejects.toThrow(BadRequestException);

      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('should NOT increment book quantity if status stays BORROWED', async () => {
      prismaMock.borrowRecord.findUnique.mockResolvedValue({
        id: 'borrow-1',
        bookId: 'book-1',
        status: BorrowStatus.BORROWED,
      });

      const bookUpdateMock = jest.fn();
      prismaMock.$transaction.mockImplementation(
        (cb: (tx: unknown) => unknown) =>
          cb({ book: { update: bookUpdateMock } }),
      );

      prismaMock.borrowRecord.update.mockResolvedValue({
        id: 'borrow-1',
        status: BorrowStatus.BORROWED,
      });

      await service.update('borrow-1', {});

      expect(bookUpdateMock).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when transaction fails', async () => {
      prismaMock.borrowRecord.findUnique.mockResolvedValue({
        id: 'borrow-1',
        bookId: 'book-1',
        status: BorrowStatus.BORROWED,
      });

      prismaMock.$transaction.mockRejectedValue(new Error('DB error'));

      await expect(
        service.update('borrow-1', { status: BorrowStatus.Returned }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
