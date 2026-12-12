import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReturnsService } from './returns.service';
import { ListReturnsDto } from './returns.dto';

@ApiTags('returns')
@Controller('returns')
export class ReturnsController {
  constructor(private readonly service: ReturnsService) {}
  @Get() findAll(@Query() q: ListReturnsDto) { return this.service.findAll(q); }
}
