import { ScanStatus } from '../utils/scan.constants';

export class ScanStatusDto {
  scanId: string;
  status: ScanStatus;
  progress?: {
    eventsReceived: number;
    eventsProcessed: number;
  };
  error?: { code: string; message: string };
}

export class CreateScanResponseDto {
  scan: {
    id: string;
    websiteId: string;
    status: ScanStatus;
    createdAt: string;
  };
}
