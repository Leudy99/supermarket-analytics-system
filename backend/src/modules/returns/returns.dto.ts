import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { PageDto } from '../../common/filters.dto';

export class ListReturnsDto extends PageDto {
  @ApiPropertyOptional({ enum: ['date', 'refund'] }) @IsOptional() @IsIn(['date', 'refund']) sortBy?: string = 'date';
}

export class ReturnItemDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) saleDetailId: number;
  @ApiProperty() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity: number;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) reasonId: number;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) dispositionId: number;
}

export class ReturnRefundDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) paymentMethodId: number;
  @ApiProperty() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) amount: number;
}

/** El importe a reembolsar lo calcula el servidor (proporcional al precio cobrado). */
export class CreateReturnDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) saleId: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) notes?: string;
  @ApiProperty({ type: [ReturnItemDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ReturnItemDto) items: ReturnItemDto[];
  @ApiProperty({ type: [ReturnRefundDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ReturnRefundDto) refunds: ReturnRefundDto[];
}
