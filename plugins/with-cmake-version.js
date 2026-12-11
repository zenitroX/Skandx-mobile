// Pins the CMake version that compiles native modules in a local Android build.
//
// The SDK's default CMake (3.22.1) bundles a ninja without Windows long-path support.
// react-native-gesture-handler's codegen writes object files under paths longer than
// Windows' 260-character limit, so the build fails there. CMake 4.x bundles a long-path
// aware ninja, so this plugin selects it in android/app/build.gradle.
const { withAppBuildGradle } = require('expo/config-plugins');

const CMAKE_VERSION = '4.1.2';
const MARKER = 'with-cmake-version';

function addCmakeVersion(contents) {
  // Idempotent: prebuild may run again on an android/ folder that already has the block.
  if (contents.includes(MARKER)) return contents;

  const block = [
    `    // ${MARKER}: see plugins/with-cmake-version.js`,
    '    externalNativeBuild {',
    '        cmake {',
    `            version '${CMAKE_VERSION}'`,
    '        }',
    '    }',
    '',
  ].join('\n');

  // Insert just inside the top-level android { } block.
  const next = contents.replace(/^android\s*\{\r?\n/m, (match) => match + block);
  if (next === contents) {
    throw new Error('with-cmake-version: could not find the android {} block in app/build.gradle');
  }
  return next;
}

module.exports = function withCmakeVersion(config) {
  // Only Windows hits the 260-character limit. EAS cloud builds run on Linux, and their
  // images may not have CMake 4.1.2 installed, so leave their Gradle config alone.
  if (process.platform !== 'win32') return config;

  return withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = addCmakeVersion(mod.modResults.contents);
    return mod;
  });
};
