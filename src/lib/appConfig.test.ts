// Release settings that Google Play and account safety depend on.
import config from '../../app.config';

describe('app config', () => {
  it('answers links only under its own package name', () => {
    expect(config.android?.package).toBe('com.skandaxis.app');
    expect(config.ios?.bundleIdentifier).toBe('com.skandaxis.app');
    expect(config.scheme).toBe(config.android?.package);
  });

  it('keeps account data out of phone backups', () => {
    expect(config.android?.allowBackup).toBe(false);
  });

  it('blocks the permissions the app does not need', () => {
    expect(config.android?.blockedPermissions).toEqual(expect.arrayContaining([
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]));
  });
});
