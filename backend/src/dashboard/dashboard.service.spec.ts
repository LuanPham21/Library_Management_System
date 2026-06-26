import { Test, TestingModule } from '@nestjs/testing';

import { prismaMock } from 'src/test/prisma-mock';
import { DashboardService } from './dashboard.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { Profile } from 'src/common/types/profile.type';

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getStats', () => {
    const adminProfile = {
      id: 'user-1',
      role: { name: 'Admin' },
    } as Profile;

    const userProfile = {
      id: 'user-2',
      role: { name: 'User' },
    } as Profile;

    it('should return full stats for Admin role', async () => {
      prismaMock.book.count.mockResolvedValue(10);
      prismaMock.user.count.mockResolvedValue(5);
      prismaMock.author.count.mockResolvedValue(3);
      prismaMock.category.count.mockResolvedValue(2);
      prismaMock.borrowRecord.count
        .mockResolvedValueOnce(4)
        .mockResolvedValueOnce(7)
        .mockResolvedValueOnce(1);

      const result = await service.getStats(adminProfile);

      expect(result).toEqual({
        totalBooks: 10,
        totalUsers: 5,
        totalAuthors: 3,
        totalCategories: 2,
        totalBorrowed: 4,
        returnedThisMonth: 7,
        totalOverdue: 1,
      });

      expect(prismaMock.borrowRecord.count).toHaveBeenCalledTimes(3);
    });

    it('should return 0 for borrow-related stats when role is not Admin', async () => {
      prismaMock.book.count.mockResolvedValue(10);
      prismaMock.user.count.mockResolvedValue(5);
      prismaMock.author.count.mockResolvedValue(3);
      prismaMock.category.count.mockResolvedValue(2);

      const result = await service.getStats(userProfile);

      expect(result).toEqual({
        totalBooks: 10,
        totalUsers: 5,
        totalAuthors: 3,
        totalCategories: 2,
        totalBorrowed: 0,
        returnedThisMonth: 0,
        totalOverdue: 0,
      });

      expect(prismaMock.borrowRecord.count).not.toHaveBeenCalled();
    });

    it('should treat user with no role as non-admin', async () => {
      const noRoleProfile = { id: 'user-3', role: null } as Profile;

      prismaMock.book.count.mockResolvedValue(1);
      prismaMock.user.count.mockResolvedValue(1);
      prismaMock.author.count.mockResolvedValue(1);
      prismaMock.category.count.mockResolvedValue(1);

      const result = await service.getStats(noRoleProfile);

      expect(result.totalBorrowed).toBe(0);
      expect(prismaMock.borrowRecord.count).not.toHaveBeenCalled();
    });

    it('should query returnedThisMonth using start of current month', async () => {
      prismaMock.book.count.mockResolvedValue(0);
      prismaMock.user.count.mockResolvedValue(0);
      prismaMock.author.count.mockResolvedValue(0);
      prismaMock.category.count.mockResolvedValue(0);
      prismaMock.borrowRecord.count.mockResolvedValue(0);

      await service.getStats(adminProfile);

      const returnedThisMonthCall =
        prismaMock.borrowRecord.count.mock.calls[1][0];
      const gteDate = returnedThisMonthCall.where.returnDate.gte as Date;

      expect(gteDate.getDate()).toBe(1);
      expect(gteDate.getHours()).toBe(0);
    });

    it('should query totalOverdue with dueDate less than today', async () => {
      prismaMock.book.count.mockResolvedValue(0);
      prismaMock.user.count.mockResolvedValue(0);
      prismaMock.author.count.mockResolvedValue(0);
      prismaMock.category.count.mockResolvedValue(0);
      prismaMock.borrowRecord.count.mockResolvedValue(0);

      await service.getStats(adminProfile);

      const overdueCall = prismaMock.borrowRecord.count.mock.calls[2][0];
      expect(overdueCall.where.status).toBe('BORROWED');
      expect(overdueCall.where.dueDate.lt).toBeInstanceOf(Date);
    });
  });

  describe('getTopBooks', () => {
    it('should return top 5 books ordered by borrow count', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        {
          id: 'book-1',
          title: 'Clean Code',
          author: { id: 'author-1', name: 'Robert C. Martin' },
          _count: { borrowRecords: 42 },
        },
      ]);

      const result = await service.getTopBooks();

      expect(prismaMock.book.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null },
          orderBy: { borrowRecords: { _count: 'desc' } },
          take: 5,
        }),
      );

      expect(result[0]).toEqual({
        id: 'book-1',
        title: 'Clean Code',
        borrowRecordCount: 42,
        author: { id: 'author-1', name: 'Robert C. Martin' },
      });
    });

    it('should return empty array when no books exist', async () => {
      prismaMock.book.findMany.mockResolvedValue([]);

      const result = await service.getTopBooks();

      expect(result).toEqual([]);
    });
  });

  describe('getTopCategories', () => {
    it('should calculate percentage correctly across categories', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        { id: 'cat-1', name: 'Programming', borrowRecordCount: BigInt(30) },
        { id: 'cat-2', name: 'Science', borrowRecordCount: BigInt(20) },
      ]);

      const result = await service.getTopCategories();

      expect(result[0]).toEqual({
        id: 'cat-1',
        name: 'Programming',
        borrowRecordCount: 30,
        pct: 60,
      });
      expect(result[1]).toEqual({
        id: 'cat-2',
        name: 'Science',
        borrowRecordCount: 20,
        pct: 40,
      });
    });

    it('should return pct 0 when total is 0 (avoid division by zero)', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        { id: 'cat-1', name: 'Empty', borrowRecordCount: BigInt(0) },
      ]);

      const result = await service.getTopCategories();

      expect(result[0].pct).toBe(0);
    });

    it('should return empty array when no categories have borrow records', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);

      const result = await service.getTopCategories();

      expect(result).toEqual([]);
    });

    it('should correctly convert bigint to number', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        { id: 'cat-1', name: 'Programming', borrowRecordCount: BigInt(15) },
      ]);

      const result = await service.getTopCategories();

      expect(typeof result[0].borrowRecordCount).toBe('number');
      expect(result[0].borrowRecordCount).toBe(15);
    });
  });

  describe('getRecentBorrows', () => {
    it('should return 10 most recent borrows ordered by borrowDate desc', async () => {
      const mockRecords = [
        {
          id: 'borrow-1',
          borrowDate: new Date(),
          dueDate: new Date(),
          returnDate: null,
          status: 'BORROWED',
          user: { name: 'User A' },
          book: { title: 'Clean Code', author: { name: 'Robert C. Martin' } },
        },
      ];
      prismaMock.borrowRecord.findMany.mockResolvedValue(mockRecords);

      const result = await service.getRecentBorrows();

      expect(prismaMock.borrowRecord.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 10,
          orderBy: { borrowDate: 'desc' },
        }),
      );
      expect(result).toEqual(mockRecords);
    });
  });
});
