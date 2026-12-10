import { parseIndianMobile, parsePhone } from './phone';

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

describe('parseIndianMobile', () => {
  it.each([
    ['9876543210'],
    ['98765 43210'],
    ['+919876543210'],
    ['+91 98765 43210'],
    ['+91-98765-43210'],
    ['09876543210'],
  ])('accepts %s as +919876543210', (input) => {
    expect(parseIndianMobile(input)).toEqual({ valid: true, e164: '+919876543210' });
  });

  it('rejects foreign numbers', () => {
    const r = parseIndianMobile('+12025551234');
    expect(r.valid).toBe(false);
    expect(r.error).toBe('Enter an Indian mobile number');
  });

  it.each([
    ['', 'Enter your phone number'],
    ['987654321', 'Enter a 10-digit mobile number'],
    ['98765432101', 'Enter a 10-digit mobile number'],
    ['5876543210', 'Indian mobile numbers start with 6, 7, 8 or 9'],
    ['abcdefghij', 'Enter a 10-digit mobile number'],
  ])('rejects %p', (input, error) => {
    const r = parseIndianMobile(input);
    expect(r.valid).toBe(false);
    expect(r.error).toBe(error);
  });
});
