import { Test, TestingModule } from '@nestjs/testing';

import { BookService } from './book.service';
import { prismaMock } from 'src/test/prisma-mock';
import { BookController } from './book.controller';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('BookController', () => {
  let controller: BookController;
  let bookService: BookService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BookController],
      providers: [
        BookService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<BookController>(BookController);
    bookService = module.get<BookService>(BookService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call bookService.create with dto', async () => {
      const dto = {
        title: 'Clean Code',
        description: 'A book',
        quantity: 5,
        authorId: 'author-1',
        categoryId: 'cat-1',
      };
      const expected = { id: 'book-1', title: 'Clean Code' };

      jest.spyOn(bookService, 'create').mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(bookService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should call bookService.findAll with query', async () => {
      const query = { page: 1, pageSize: 10, search: 'clean' };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest.spyOn(bookService, 'findAll').mockResolvedValue(expected as any);

      const result = await controller.findAll(query);

      expect(bookService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('should call bookService.findOne with id', async () => {
      const expected = { id: 'book-1', title: 'Clean Code' };

      jest.spyOn(bookService, 'findOne').mockResolvedValue(expected as any);

      const result = await controller.findOne('book-1');

      expect(bookService.findOne).toHaveBeenCalledWith('book-1');
      expect(result).toEqual(expected);
    });
  });

  describe('findBookByAuthorId', () => {
    it('should call bookService.findBookByAuthorId with id and query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest
        .spyOn(bookService, 'findBookByAuthorId')
        .mockResolvedValue(expected as any);

      const result = await controller.findBookByAuthorId('author-1', query);

      expect(bookService.findBookByAuthorId).toHaveBeenCalledWith(
        'author-1',
        query,
      );
      expect(result).toEqual(expected);
    });
  });

  describe('findBookByCategoryId', () => {
    it('should call bookService.findBookByCategoryId with id and query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest
        .spyOn(bookService, 'findBookByCategoryId')
        .mockResolvedValue(expected as any);

      const result = await controller.findBookByCategoryId('cat-1', query);

      expect(bookService.findBookByCategoryId).toHaveBeenCalledWith(
        'cat-1',
        query,
      );
      expect(result).toEqual(expected);
    });
  });

  describe('update', () => {
    it('should call bookService.update with id and dto', async () => {
      const dto = { title: 'New Title' };
      const expected = { id: 'book-1', title: 'New Title' };

      jest.spyOn(bookService, 'update').mockResolvedValue(expected as any);

      const result = await controller.update('book-1', dto);

      expect(bookService.update).toHaveBeenCalledWith('book-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should call bookService.remove with id', async () => {
      const expected = { id: 'book-1', deletedAt: new Date() };

      jest.spyOn(bookService, 'remove').mockResolvedValue(expected as any);

      const result = await controller.remove('book-1');

      expect(bookService.remove).toHaveBeenCalledWith('book-1');
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when book is borrowed', async () => {
      jest
        .spyOn(bookService, 'remove')
        .mockRejectedValue(new Error('Không thể xoá sách đang được mượn'));

      await expect(controller.remove('book-1')).rejects.toThrow(
        'Không thể xoá sách đang được mượn',
      );
    });
  });
});
