import { Type } from 'class-transformer';
import { IsDate, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBorrowRecordDto {
  @ApiPropertyOptional()
  @IsString()
  userId: string;

  @ApiPropertyOptional()
  @IsString()
  bookId: string;

  @ApiProperty()
  @Type(() => Date)
  @IsDate()
  dueDate: string;
}
