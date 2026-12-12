import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';

export class TransferItemDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) productId: number;
  @ApiProperty() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity: number;
}
export class CreateTransferDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) sourceBranchId: number;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) destinationBranchId: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) notes?: string;
  @ApiProperty({ type: [TransferItemDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => TransferItemDto) items: TransferItemDto[];
}
