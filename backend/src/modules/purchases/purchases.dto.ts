import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { PageDto } from '../../common/filters.dto';

export class ListPurchasesDto extends PageDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) supplierId?: number;
}
export class PurchaseItemDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) productId: number;
  @ApiProperty() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity: number;
  @ApiProperty({ description: 'Costo unitario histórico' }) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 4 }) @Min(0) unitCost: number;
}
export class CreatePurchaseDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) branchId: number;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) supplierId: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) supplierInvoiceNumber?: string;
  @ApiProperty({ type: [PurchaseItemDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => PurchaseItemDto) items: PurchaseItemDto[];
}
