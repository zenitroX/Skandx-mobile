import {
  buildLeadBody, DUPLICATE_REQUEST_MESSAGE, enquiryErrorMessage, isSignInError, MESSAGE_MAX, validateEnquiry,
} from './enquiry';

const valid = { name: 'Priya Raman', phone: '98765 43210', message: '' };

describe('validateEnquiry', () => {
  it('accepts valid input and normalises it', () => {
    expect(validateEnquiry({ name: '  Priya Raman ', phone: '+91 98765 43210', message: '  Is the title clear?  ' })).toEqual({
      ok: true,
      value: { name: 'Priya Raman', phone: '+919876543210', message: 'Is the title clear?' },
    });
  });

  it('leaves out an empty or blank message', () => {
    const res = validateEnquiry({ ...valid, message: '   ' });
    expect(res.ok && res.value.message).toBeUndefined();
  });

  it.each([
    ['', 'Enter your name'],
    ['   ', 'Enter your name'],
    ['A', 'Name must be at least 2 characters'],
    ['x'.repeat(81), 'Name must be 80 characters or fewer'],
  ])('rejects name %p', (name, error) => {
    expect(validateEnquiry({ ...valid, name })).toEqual({ ok: false, errors: { name: error } });
  });

  it('rejects a foreign phone number', () => {
    expect(validateEnquiry({ ...valid, phone: '+12025551234' })).toEqual({
      ok: false,
      errors: { phone: 'Enter an Indian mobile number' },
    });
  });

  it('accepts a message of exactly the maximum length and rejects one over it', () => {
    expect(validateEnquiry({ ...valid, message: 'm'.repeat(MESSAGE_MAX) }).ok).toBe(true);
    expect(validateEnquiry({ ...valid, message: 'm'.repeat(MESSAGE_MAX + 1) })).toEqual({
      ok: false,
      errors: { message: 'Message must be 1000 characters or fewer' },
    });
  });

  it('reports every invalid field at once', () => {
    const res = validateEnquiry({ name: '', phone: '123', message: '' });
    expect(res.ok).toBe(false);
    expect(!res.ok && Object.keys(res.errors).sort()).toEqual(['name', 'phone']);
  });
});

describe('buildLeadBody', () => {
  it('builds a free GENERAL_GUIDANCE lead for the prefilled property', () => {
    expect(
      buildLeadBody({ id: 'p-42', title: '3 BHK flat, Anna Nagar' }, { name: 'Priya', phone: '+919876543210' }),
    ).toEqual({
      propertyId: 'p-42',
      propertyTitle: '3 BHK flat, Anna Nagar',
      customerName: 'Priya',
      phone: '+919876543210',
      preferredContact: 'PHONE',
      inquiryType: 'GENERAL_GUIDANCE',
      message: undefined,
    });
  });
});

describe('enquiryErrorMessage', () => {
  it('uses the shared duplicate-request text for 409', () => {
    expect(enquiryErrorMessage({ status: 409, message: 'An active request already exists' })).toBe(DUPLICATE_REQUEST_MESSAGE);
    expect(DUPLICATE_REQUEST_MESSAGE).toBe('You already have an open request for this property. See Profile → Requests.');
  });

  it('uses Retry-After for 429, defaulting to 60 seconds', () => {
    expect(enquiryErrorMessage({ status: 429, retryAfterSeconds: 30 })).toBe('Too many requests. Try again in 30 seconds.');
    expect(enquiryErrorMessage({ status: 429 })).toBe('Too many requests. Try again in 60 seconds.');
  });

  it('asks the user to sign in again for 401', () => {
    expect(enquiryErrorMessage({ status: 401, message: 'Unauthorized' })).toBe('Your session has expired. Please sign in again.');
    expect(isSignInError({ status: 401 })).toBe(true);
    expect(isSignInError({ status: 409 })).toBe(false);
    expect(isSignInError(null)).toBe(false);
  });

  it('passes through network and validation messages', () => {
    expect(enquiryErrorMessage({ status: 0, message: "Couldn't reach SKANDX." })).toBe("Couldn't reach SKANDX.");
    expect(enquiryErrorMessage({ status: 400, message: 'Unsupported inquiryType.' })).toBe('Unsupported inquiryType.');
  });

  it('falls back to a generic message', () => {
    expect(enquiryErrorMessage({ status: 500 })).toBe("Couldn't send your enquiry. Please try again.");
    expect(enquiryErrorMessage(undefined)).toBe("Couldn't send your enquiry. Please try again.");
  });
});
