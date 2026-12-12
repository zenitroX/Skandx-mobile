import { MIN_PASSWORD_LENGTH, validateNewPassword } from './password';

describe('validateNewPassword', () => {
  it('accepts a matching password of the minimum length', () => {
    expect(validateNewPassword('abc123', 'abc123')).toBeNull();
  });
  it('accepts a long matching password', () => {
    expect(validateNewPassword('correct horse battery staple', 'correct horse battery staple')).toBeNull();
  });
  it('asks for a password when empty', () => {
    expect(validateNewPassword('', '')).toBe('Enter a new password.');
  });
  it('rejects a password shorter than the minimum', () => {
    expect(validateNewPassword('abc12', 'abc12')).toBe(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  });
  it('checks length before the confirmation', () => {
    expect(validateNewPassword('abc', 'xyz')).toMatch(/at least/);
  });
  it('asks for the confirmation when it is empty', () => {
    expect(validateNewPassword('abc123', '')).toBe('Confirm your new password.');
  });
  it('rejects a confirmation that does not match', () => {
    expect(validateNewPassword('abc123', 'abc124')).toBe("Passwords don't match.");
  });
  it('treats case and spaces as significant', () => {
    expect(validateNewPassword('Abc123', 'abc123')).toBe("Passwords don't match.");
    expect(validateNewPassword('abc123 ', 'abc123')).toBe("Passwords don't match.");
  });
});
