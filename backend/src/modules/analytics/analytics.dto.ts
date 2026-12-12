import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { PeriodFilterDto } from '../../common/filters.dto';

export class TopProductsDto extends PeriodFilterDto {
  @ApiPropertyOptional({ default: 10 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number = 10;
  @ApiPropertyOptional({ enum: ['revenue', 'quantity', 'name'] }) @IsOptional() @IsIn(['revenue', 'quantity', 'name']) sortBy?: string = 'revenue';
  @ApiPropertyOptional({ enum: ['asc', 'desc'] }) @IsOptional() @IsIn(['asc', 'desc']) order?: 'asc' | 'desc' = 'desc';
}

export class CustomerSummaryDto extends PeriodFilterDto {
  @ApiPropertyOptional({ default: 20 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit?: number = 20;
  @ApiPropertyOptional({ enum: ['spent', 'visits', 'average', 'name'] }) @IsOptional() @IsIn(['spent', 'visits', 'average', 'name']) sortBy?: string = 'spent';
  @ApiPropertyOptional({ enum: ['asc', 'desc'] }) @IsOptional() @IsIn(['asc', 'desc']) order?: 'asc' | 'desc' = 'desc';
}
