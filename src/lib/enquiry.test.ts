import { DUPLICATE_REQUEST_MESSAGE, enquiryErrorMessage } from './enquiry';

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
  });

  it('passes through network and validation messages', () => {
    expect(enquiryErrorMessage({ status: 0, message: "Couldn't reach Skandaxis." })).toBe("Couldn't reach Skandaxis.");
    expect(enquiryErrorMessage({ status: 400, message: 'Unsupported inquiryType.' })).toBe('Unsupported inquiryType.');
  });

  it('falls back to a generic message', () => {
    expect(enquiryErrorMessage({ status: 500 })).toBe("Couldn't send your enquiry. Please try again.");
    expect(enquiryErrorMessage(undefined)).toBe("Couldn't send your enquiry. Please try again.");
  });
});
