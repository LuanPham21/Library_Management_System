import { Test, TestingModule } from '@nestjs/testing';

import { AuthorService } from './author.service';
import { prismaMock } from 'src/test/prisma-mock';
import { AuthorController } from './author.controller';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('AuthorController', () => {
  let controller: AuthorController;
  let authorService: AuthorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthorController],
      providers: [
        AuthorService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<AuthorController>(AuthorController);
    authorService = module.get<AuthorService>(AuthorService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call authorService.create with dto', async () => {
      const dto = { name: 'Robert C. Martin' };
      const expected = { id: 'author-1', name: 'Robert C. Martin' };

      jest.spyOn(authorService, 'create').mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(authorService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should call authorService.findAll with query params', async () => {
      const query = { page: 1, pageSize: 10, search: 'martin' };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest.spyOn(authorService, 'findAll').mockResolvedValue(expected as any);

      const result = await controller.findAll(query);

      expect(authorService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('should call authorService.findOne with id', async () => {
      const expected = {
        id: 'author-1',
        name: 'Robert C. Martin',
        bookCount: 2,
      };

      jest.spyOn(authorService, 'findOne').mockResolvedValue(expected as any);

      const result = await controller.findOne('author-1');

      expect(authorService.findOne).toHaveBeenCalledWith('author-1');
      expect(result).toEqual(expected);
    });

    it('should propagate NotFoundException from service', async () => {
      jest
        .spyOn(authorService, 'findOne')
        .mockRejectedValue(new Error('Author not found'));

      await expect(controller.findOne('nonexistent')).rejects.toThrow(
        'Author not found',
      );
    });
  });

  describe('update', () => {
    it('should call authorService.update with id and dto', async () => {
      const dto = { name: 'New Name' };
      const expected = { id: 'author-1', name: 'New Name' };

      jest.spyOn(authorService, 'update').mockResolvedValue(expected as any);

      const result = await controller.update('author-1', dto);

      expect(authorService.update).toHaveBeenCalledWith('author-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should call authorService.remove with id', async () => {
      const expected = { id: 'author-1', deletedAt: new Date() };

      jest.spyOn(authorService, 'remove').mockResolvedValue(expected as any);

      const result = await controller.remove('author-1');

      expect(authorService.remove).toHaveBeenCalledWith('author-1');
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when author has linked books', async () => {
      jest
        .spyOn(authorService, 'remove')
        .mockRejectedValue(
          new Error('Cannot delete author. 3 books are using this author.'),
        );

      await expect(controller.remove('author-1')).rejects.toThrow(
        'Cannot delete author',
      );
    });
  });
});
