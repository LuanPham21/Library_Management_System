import { Test, TestingModule } from '@nestjs/testing';

import { prismaMock } from 'src/test/prisma-mock';
import { BorrowRecordService } from './borrow-record.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { BorrowRecordController } from './borrow-record.controller';

describe('BorrowRecordController', () => {
  let controller: BorrowRecordController;
  let borrowRecordService: BorrowRecordService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BorrowRecordController],
      providers: [
        BorrowRecordService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<BorrowRecordController>(BorrowRecordController);
    borrowRecordService = module.get<BorrowRecordService>(BorrowRecordService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call borrowRecordService.create with dto', async () => {
      const dto = {
        userId: 'user-1',
        bookId: 'book-1',
        dueDate: new Date().toDateString(),
      };
      const expected = { id: 'borrow-1', status: 'BORROWED' };

      jest
        .spyOn(borrowRecordService, 'create')
        .mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(borrowRecordService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when book out of stock', async () => {
      jest
        .spyOn(borrowRecordService, 'create')
        .mockRejectedValue(new Error('Book is out of stock'));

      await expect(
        controller.create({
          userId: 'user-1',
          bookId: 'book-1',
          dueDate: new Date().toDateString(),
        }),
      ).rejects.toThrow('Book is out of stock');
    });
  });

  describe('findAll', () => {
    it('should call borrowRecordService.findAll with query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = {
        data: [],
        meta: {
          page: 1,
          pageSize: 10,
          total: 0,
          totalOverDue: 0,
          totalPages: 0,
        },
      };

      jest
        .spyOn(borrowRecordService, 'findAll')
        .mockResolvedValue(expected as any);

      const result = await controller.findAll(query);

      expect(borrowRecordService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('should call borrowRecordService.findOne with id', async () => {
      const expected = { id: 'borrow-1' };

      jest
        .spyOn(borrowRecordService, 'findOne')
        .mockResolvedValue(expected as any);

      const result = await controller.findOne('borrow-1');

      expect(borrowRecordService.findOne).toHaveBeenCalledWith('borrow-1');
      expect(result).toEqual(expected);
    });
  });

  describe('findBorrowRecordByBookId', () => {
    it('should call service with bookId and query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = { data: [], meta: {} };

      jest
        .spyOn(borrowRecordService, 'findBorrowRecordByBookId')
        .mockResolvedValue(expected as any);

      const result = await controller.findBorrowRecordByBookId('book-1', query);

      expect(borrowRecordService.findBorrowRecordByBookId).toHaveBeenCalledWith(
        'book-1',
        query,
      );
      expect(result).toEqual(expected);
    });
  });

  describe('findBorrowRecordByUserId', () => {
    it('should call service with userId and query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = { data: [], meta: {} };

      jest
        .spyOn(borrowRecordService, 'findBorrowRecordByUserId')
        .mockResolvedValue(expected as any);

      const result = await controller.findBorrowRecordByUserId('user-1', query);

      expect(borrowRecordService.findBorrowRecordByUserId).toHaveBeenCalledWith(
        'user-1',
        query,
      );
      expect(result).toEqual(expected);
    });
  });

  describe('update', () => {
    it('should call borrowRecordService.update with id and dto', async () => {
      const dto = { status: 'Returned' as any };
      const expected = { id: 'borrow-1', status: 'Returned' };

      jest
        .spyOn(borrowRecordService, 'update')
        .mockResolvedValue(expected as any);

      const result = await controller.update('borrow-1', dto);

      expect(borrowRecordService.update).toHaveBeenCalledWith('borrow-1', dto);
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when already returned', async () => {
      jest
        .spyOn(borrowRecordService, 'update')
        .mockRejectedValue(new Error('Book already returned'));

      await expect(
        controller.update('borrow-1', { status: 'Returned' as any }),
      ).rejects.toThrow('Book already returned');
    });
  });

  describe('remove', () => {
    it('should call borrowRecordService.remove with id', async () => {
      jest
        .spyOn(borrowRecordService, 'remove')
        .mockReturnValue('This action removes a #borrow-1 borrowRecord');

      const result = controller.remove('borrow-1');

      expect(borrowRecordService.remove).toHaveBeenCalledWith('borrow-1');
      expect(result).toBe('This action removes a #borrow-1 borrowRecord');
    });
  });
});
