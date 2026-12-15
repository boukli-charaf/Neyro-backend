import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  MaxLength,
  ValidateNested,
} from 'class-validator';

class BrowserInfoDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  version?: string;
}

export class CreateScanDto {
  @IsUUID()
  websiteId: string;

  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  url: string;

  @IsString()
  @MaxLength(512)
  origin: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => BrowserInfoDto)
  browser?: BrowserInfoDto;

  @IsString()
  @MaxLength(32)
  extensionVersion: string;
}
