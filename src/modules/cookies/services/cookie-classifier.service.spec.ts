import { CookieClassifierService } from './cookie-classifier.service';
import { CookieObservation } from '../entities/cookie-observation.entity';

describe('CookieClassifierService', () => {
  const service = new CookieClassifierService();

  function observe(
    overrides: Partial<CookieObservation> = {},
  ): CookieObservation {
    return {
      id: 'test',
      scanId: 'scan',
      cookieId: 'cookie',
      name: '_ga',
      domain: 'example.com',
      path: '/',
      type: 'UNKNOWN',
      secure: false,
      httpOnly: false,
      sameSite: 'UNKNOWN',
      firstParty: true,
      detectedAt: new Date(),
      ...overrides,
    };
  }

  it('classifies _ga as ANALYTICS', () => {
    expect(service.classify(observe({ name: '_ga' }))).toBe('ANALYTICS');
  });

  it('classifies _gid as ANALYTICS', () => {
    expect(service.classify(observe({ name: '_gid' }))).toBe('ANALYTICS');
  });

  it('classifies _fbp as ADVERTISING', () => {
    expect(service.classify(observe({ name: '_fbp' }))).toBe('ADVERTISING');
  });

  it('classifies _pin_* as ADVERTISING', () => {
    expect(service.classify(observe({ name: '_pin_123' }))).toBe('ADVERTISING');
  });

  it('classifies session cookie as NECESSARY', () => {
    expect(service.classify(observe({ name: 'sessionid' }))).toBe('NECESSARY');
  });

  it('classifies csrf as NECESSARY', () => {
    expect(service.classify(observe({ name: 'csrf_token' }))).toBe('NECESSARY');
  });

  it('classifies lang as FUNCTIONAL', () => {
    expect(service.classify(observe({ name: 'lang_en' }))).toBe('FUNCTIONAL');
  });

  it('classifies first-party unknown as NECESSARY', () => {
    expect(
      service.classify(observe({ name: 'mycookie', firstParty: true })),
    ).toBe('NECESSARY');
  });

  it('classifies third-party unknown as UNKNOWN', () => {
    expect(
      service.classify(observe({ name: 'mycookie', firstParty: false })),
    ).toBe('UNKNOWN');
  });
});
