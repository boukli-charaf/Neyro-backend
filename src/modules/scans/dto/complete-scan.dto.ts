import { IsDateString, IsInt, IsOptional, Min } from 'class-validator';

export class CompleteScanDto {
  @IsDateString()
  clientCompletedAt: string;

  @IsInt()
  @Min(0)
  eventCount: number;

  @IsOptional()
  @IsDateString()
  lastEventTimestamp?: string;
}
