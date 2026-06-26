import { Test, TestingModule } from '@nestjs/testing';

import { RoleService } from './role.service';
import { prismaMock } from 'src/test/prisma-mock';
import { RoleController } from './role.controller';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('RoleController', () => {
  let controller: RoleController;
  let roleService: RoleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoleController],
      providers: [
        RoleService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<RoleController>(RoleController);
    roleService = module.get<RoleService>(RoleService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call roleService.create with dto', async () => {
      const dto = { name: 'Admin' };
      const expected = { id: 'role-1', name: 'Admin' };

      jest.spyOn(roleService, 'create').mockResolvedValue(expected as any);

      const result = await controller.create(dto);

      expect(roleService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should call roleService.findAll with query', async () => {
      const query = { page: 1, pageSize: 10 };
      const expected = {
        data: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
      };

      jest.spyOn(roleService, 'findAll').mockResolvedValue(expected as any);

      const result = await controller.findAll(query);

      expect(roleService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('findOne', () => {
    it('should call roleService.findOne with id', async () => {
      const expected = { id: 'role-1', name: 'Admin', userCount: 4 };

      jest.spyOn(roleService, 'findOne').mockResolvedValue(expected as any);

      const result = await controller.findOne('role-1');

      expect(roleService.findOne).toHaveBeenCalledWith('role-1');
      expect(result).toEqual(expected);
    });
  });

  describe('update', () => {
    it('should call roleService.update with id and dto', async () => {
      const dto = { name: 'New Name' };
      const expected = { id: 'role-1', name: 'New Name' };

      jest.spyOn(roleService, 'update').mockResolvedValue(expected as any);

      const result = await controller.update('role-1', dto);

      expect(roleService.update).toHaveBeenCalledWith('role-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should call roleService.remove with id', async () => {
      const expected = { id: 'role-1', deletedAt: new Date() };

      jest.spyOn(roleService, 'remove').mockResolvedValue(expected as any);

      const result = await controller.remove('role-1');

      expect(roleService.remove).toHaveBeenCalledWith('role-1');
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException when users still assigned to role', async () => {
      jest
        .spyOn(roleService, 'remove')
        .mockRejectedValue(
          new Error('Cannot delete role. 4 users are using this role.'),
        );

      await expect(controller.remove('role-1')).rejects.toThrow(
        'Cannot delete role',
      );
    });
  });
});
