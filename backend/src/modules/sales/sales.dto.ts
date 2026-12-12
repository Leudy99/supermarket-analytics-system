import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { PageDto } from '../../common/filters.dto';

export class ListSalesDto extends PageDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) customerId?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) productId?: number;
  @ApiPropertyOptional({ enum: ['COMPLETED', 'CANCELLED'] }) @IsOptional() @IsIn(['COMPLETED', 'CANCELLED']) status?: string;
  @ApiPropertyOptional({ enum: ['date', 'total', 'quantity'] }) @IsOptional() @IsIn(['date', 'total', 'quantity']) sortBy?: string = 'date';
}

export class SaleItemDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) productId: number;
  @ApiProperty({ example: 2 }) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity: number;
  @ApiPropertyOptional({ description: 'Descuento de línea (importe)' }) @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) discountAmount?: number;
}

export class SalePaymentDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) paymentMethodId: number;
  @ApiProperty() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) amount: number;
}

/** Los precios y totales se calculan en el servidor; el cliente no los envía. */
export class CreateSaleDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) branchId: number;
  @ApiPropertyOptional({ description: 'Omitir para venta ocasional' }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) customerId?: number;
  @ApiProperty({ type: [SaleItemDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SaleItemDto) items: SaleItemDto[];
  @ApiProperty({ type: [SalePaymentDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SalePaymentDto) payments: SalePaymentDto[];
}
