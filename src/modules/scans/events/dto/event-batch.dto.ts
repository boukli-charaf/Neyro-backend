import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  ExtensionEventType,
  MAX_EVENT_BATCH_SIZE,
} from '../../utils/scan.constants';

export class ExtensionScanEventDto {
  @IsString()
  @MaxLength(128)
  clientEventId: string;

  @IsEnum(ExtensionEventType)
  type: ExtensionEventType;

  @IsDateString()
  timestamp: string;

  @IsOptional()
  @IsInt()
  relativeTimeMs?: number;

  @IsObject()
  data: Record<string, unknown>;
}

export class EventBatchDto {
  @ValidateNested({ each: true })
  @Type(() => ExtensionScanEventDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_EVENT_BATCH_SIZE)
  events: ExtensionScanEventDto[];
}
