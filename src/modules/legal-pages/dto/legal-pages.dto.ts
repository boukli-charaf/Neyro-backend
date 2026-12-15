import { IsOptional, IsString, IsNumber, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class LegalPageQueryDto {
  @IsOptional()
  @IsString()
  scanId?: string;
}
