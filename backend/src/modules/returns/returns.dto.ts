import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageDto } from '../../common/filters.dto';

export class ListReturnsDto extends PageDto {
  @ApiPropertyOptional({ enum: ['date', 'refund'] }) @IsOptional() @IsIn(['date', 'refund']) sortBy?: string = 'date';
}
