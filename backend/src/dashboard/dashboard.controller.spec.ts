import { Test, TestingModule } from '@nestjs/testing';

import { prismaMock } from 'src/test/prisma-mock';
import { DashboardService } from './dashboard.service';
import { Profile } from 'src/common/types/profile.type';
import { DashboardController } from './dashboard.controller';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('DashboardController', () => {
  let controller: DashboardController;
  let dashboardService: DashboardService;

  const mockProfile = { id: 'user-1', role: { name: 'Admin' } } as Profile;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
    dashboardService = module.get<DashboardService>(DashboardService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getStats', () => {
    it('should call dashboardService.getStats with current user', async () => {
      const expected = { totalBooks: 10, totalUsers: 5 };

      jest
        .spyOn(dashboardService, 'getStats')
        .mockResolvedValue(expected as any);

      const result = await controller.getStats(mockProfile);

      expect(dashboardService.getStats).toHaveBeenCalledWith(mockProfile);
      expect(result).toEqual(expected);
    });
  });

  describe('getTopBooks', () => {
    it('should call dashboardService.getTopBooks with no arguments', async () => {
      const expected = [{ id: 'book-1', title: 'Clean Code' }];

      jest
        .spyOn(dashboardService, 'getTopBooks')
        .mockResolvedValue(expected as any);

      const result = await controller.getTopBooks();

      expect(dashboardService.getTopBooks).toHaveBeenCalledWith();
      expect(result).toEqual(expected);
    });
  });

  describe('getTopCategories', () => {
    it('should call dashboardService.getTopCategories with no arguments', async () => {
      const expected = [{ id: 'cat-1', name: 'Programming', pct: 60 }];

      jest
        .spyOn(dashboardService, 'getTopCategories')
        .mockResolvedValue(expected as any);

      const result = await controller.getTopCategories();

      expect(dashboardService.getTopCategories).toHaveBeenCalledWith();
      expect(result).toEqual(expected);
    });
  });

  describe('getRecentBorrows', () => {
    it('should call dashboardService.getRecentBorrows (Admin-only route)', async () => {
      const expected = [{ id: 'borrow-1', status: 'BORROWED' }];

      jest
        .spyOn(dashboardService, 'getRecentBorrows')
        .mockResolvedValue(expected as any);

      const result = await controller.getRecentBorrows();

      expect(dashboardService.getRecentBorrows).toHaveBeenCalledWith();
      expect(result).toEqual(expected);
    });
  });
});
