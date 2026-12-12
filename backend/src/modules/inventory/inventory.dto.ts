import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PageDto } from '../../common/filters.dto';

export class ListInventoryDto extends PageDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) search?: string;
  @ApiPropertyOptional({ description: 'Solo productos bajo el stock mínimo' })
  @IsOptional() @Transform(({ value }) => value === 'true' || value === true) @IsBoolean() lowStockOnly?: boolean;
  @ApiPropertyOptional({ enum: ['product', 'quantity', 'category', 'branch'] }) @IsOptional() @IsIn(['product', 'quantity', 'category', 'branch']) sortBy?: string = 'product';
}

export class ListMovementsDto extends PageDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) productId?: number;
  @ApiPropertyOptional({ example: 'SALE', description: 'Código de movement_types' }) @IsOptional() @IsString() @MaxLength(30) type?: string;
  @ApiPropertyOptional({ enum: ['date', 'quantity', 'product'] }) @IsOptional() @IsIn(['date', 'quantity', 'product']) sortBy?: string = 'date';
}
