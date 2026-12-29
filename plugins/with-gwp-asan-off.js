// Android turns its GWP-ASan memory checker on for a random share of app launches. On one of those the
// checker crashed while walking a Hermes stack and then deadlocked, freezing the app. Opt out.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = function withGwpAsanOff(config) {
  return withAndroidManifest(config, (mod) => {
    AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults).$['android:gwpAsanMode'] = 'never';
    return mod;
  });
};
