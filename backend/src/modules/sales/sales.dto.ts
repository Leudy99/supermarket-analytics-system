import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PageDto } from '../../common/filters.dto';

export class ListSalesDto extends PageDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) customerId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) productId?: number;
  @ApiPropertyOptional({ enum: ['COMPLETED', 'CANCELLED'] }) @IsOptional() @IsIn(['COMPLETED', 'CANCELLED']) status?: string;
  @ApiPropertyOptional({ enum: ['date', 'total', 'quantity'] }) @IsOptional() @IsIn(['date', 'total', 'quantity']) sortBy?: string = 'date';
}
