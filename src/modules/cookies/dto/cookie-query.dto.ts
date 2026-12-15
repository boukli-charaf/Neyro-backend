import { Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from 'src/shared/dto/paginated-query.dto';
import {
  CookieConsentRelation,
  CookieType,
} from '../entities/cookie-observation.entity';

export class CookieQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(CookieType)
  type?: CookieType;

  @IsOptional()
  @IsString()
  @MaxLength(253)
  domain?: string;

  @IsOptional()
  @IsEnum(CookieConsentRelation)
  consentState?: CookieConsentRelation;
}
