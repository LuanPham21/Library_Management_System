import { Test, TestingModule } from '@nestjs/testing';

import { prismaMock } from 'src/test/prisma-mock';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CategoryController', () => {
  let controller: CategoryController;
  let categoryService: CategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<CategoryController>(CategoryController);
    categoryService = module.get<CategoryService>(CategoryService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call categoryService.create with dto', async () => {
      const dto = { name: 'Programming' };
      const expected = { id: 'cat-1', name: 'Programming' };

      jest.spyOn(categoryService, 'create').mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(categoryService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should call categoryService.findAll with query', async () => {
      const query = { page: 1, pageSize: 10, search: 'prog' };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest.spyOn(categoryService, 'findAll').mockResolvedValue(expected as any);

      const result = await controller.findAll(query);

      expect(categoryService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('should call categoryService.findOne with id', async () => {
      const expected = { id: 'cat-1', name: 'Programming', bookCount: 5 };

      jest.spyOn(categoryService, 'findOne').mockResolvedValue(expected as any);

      const result = await controller.findOne('cat-1');

      expect(categoryService.findOne).toHaveBeenCalledWith('cat-1');
      expect(result).toEqual(expected);
    });

    it('should propagate NotFoundException from service', async () => {
      jest
        .spyOn(categoryService, 'findOne')
        .mockRejectedValue(new Error('Author not found'));

      await expect(controller.findOne('nonexistent')).rejects.toThrow(
        'Author not found',
      );
    });
  });

  describe('update', () => {
    it('should call categoryService.update with id and dto', async () => {
      const dto = { name: 'New Name' };
      const expected = { id: 'cat-1', name: 'New Name' };

      jest.spyOn(categoryService, 'update').mockResolvedValue(expected as any);

      const result = await controller.update('cat-1', dto);

      expect(categoryService.update).toHaveBeenCalledWith('cat-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should call categoryService.remove with id', async () => {
      const expected = { id: 'cat-1', deletedAt: new Date() };

      jest.spyOn(categoryService, 'remove').mockResolvedValue(expected as any);

      const result = await controller.remove('cat-1');

      expect(categoryService.remove).toHaveBeenCalledWith('cat-1');
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when category has linked books', async () => {
      jest
        .spyOn(categoryService, 'remove')
        .mockRejectedValue(
          new Error('Cannot delete category. 2 books are using this category.'),
        );

      await expect(controller.remove('cat-1')).rejects.toThrow(
        'Cannot delete category',
      );
    });
  });
});
