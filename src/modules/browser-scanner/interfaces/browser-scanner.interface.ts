import { BrowserScanResult, ScanInput } from '../types/scan-observation.types';

export interface BrowserScanner {
  scan(input: ScanInput): Promise<BrowserScanResult>;
}

export const BROWSER_SCANNER = Symbol('BROWSER_SCANNER');
