import { parsePhone } from './phone';

describe('parsePhone', () => {
  it('accepts 10-digit Indian number', () => {
    const r = parsePhone('9876543210');
    expect(r.valid).toBe(true);
    expect(r.e164).toBe('+919876543210');
  });
  it('accepts with +91 prefix', () => {
    expect(parsePhone('+919876543210').e164).toBe('+919876543210');
  });
  it('accepts with leading 0', () => {
    expect(parsePhone('09876543210').e164).toBe('+919876543210');
  });
  it('rejects number starting with 5', () => {
    expect(parsePhone('5876543210').valid).toBe(false);
  });
  it('rejects too-short number', () => {
    expect(parsePhone('12345').valid).toBe(false);
  });
  it('rejects empty', () => {
    expect(parsePhone('').valid).toBe(false);
  });
  it('accepts international (non-Indian) number', () => {
    const r = parsePhone('+12025551234');
    expect(r.valid).toBe(true);
  });
});
