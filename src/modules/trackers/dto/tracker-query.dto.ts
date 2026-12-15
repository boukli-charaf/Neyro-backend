import { Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from 'src/shared/dto/paginated-query.dto';
import { TrackerCategory } from '../tracker.types';

export class TrackerQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(TrackerCategory)
  category?: TrackerCategory;

  @IsOptional()
  @IsEnum(['BEFORE_CONSENT', 'AFTER_CONSENT', 'CONSENT_UNKNOWN'])
  consentState?: 'BEFORE_CONSENT' | 'AFTER_CONSENT' | 'CONSENT_UNKNOWN';

  @IsOptional()
  @IsString()
  @MaxLength(128)
  provider?: string;
}
