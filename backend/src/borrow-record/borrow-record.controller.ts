import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';

import { BorrowRecordService } from './borrow-record.service';
import { GetBorrowRecordDto } from './dto/get-borrow-record.dto';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CreateBorrowRecordDto } from './dto/create-borrow-record.dto';
import { UpdateBorrowRecordDto } from './dto/update-borrow-record.dto';

@Controller('borrow')
export class BorrowRecordController {
  constructor(private readonly borrowRecordService: BorrowRecordService) {}

  @Roles('Admin')
  @Post()
  create(@Body() createBorrowRecordDto: CreateBorrowRecordDto) {
    return this.borrowRecordService.create(createBorrowRecordDto);
  }

  @Roles('Admin')
  @Get()
  findAll(@Query() query: GetBorrowRecordDto) {
    return this.borrowRecordService.findAll(query);
  }

  @Roles('Admin')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.borrowRecordService.findOne(id);
  }

  @Roles('Admin')
  @Get('findborrowrecordbybookid/:id')
  findBorrowRecordByBookId(
    @Param('id') id: string,
    @Query() query: GetBorrowRecordDto,
  ) {
    return this.borrowRecordService.findBorrowRecordByBookId(id, query);
  }

  @Get('findborrowrecordbyuserid/:id')
  findBorrowRecordByUserId(
    @Param('id') id: string,
    @Query() query: GetBorrowRecordDto,
  ) {
    return this.borrowRecordService.findBorrowRecordByUserId(id, query);
  }

  @Roles('Admin')
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateBorrowRecordDto: UpdateBorrowRecordDto,
  ) {
    return this.borrowRecordService.update(id, updateBorrowRecordDto);
  }

  @Roles('Admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.borrowRecordService.remove(id);
  }
}
