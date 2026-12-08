import assert from 'node:assert/strict';
import {FREE_PROFILE, normalizeStream, applySenderProfile} from '../src/utils/streamProfile.js';

assert.deepEqual(normalizeStream(), FREE_PROFILE);
assert.deepEqual(normalizeStream(null), FREE_PROFILE);

for (const [videoIn, audioIn, videoOut, audioOut] of [
  [500, 32, 500, 32],
  [240, 16, 240, 16],
  [2500, 128, 750, 32],
  ['425', '24', 425, 24],
  [200.8, 24.9, 200, 24],
  [-1, null, 750, 32],
  [true, '', 750, 32],
  ['0xff', Infinity, 750, 32],
]) {
  const profile = normalizeStream({videoBitrate: videoIn, audioBitrate: audioIn});
  assert.deepEqual(profile, {...FREE_PROFILE, videoBitrate: videoOut, audioBitrate: audioOut});
  const senders = ['video', 'audio'].map(kind => ({
    track: {kind, getSettings: () => ({width: 640, height: 360})},
    getParameters: () => ({encodings: [{}, {}]}),
    setParameters: async ({encodings}) => {
      for (const encoding of encodings) {
        assert.equal(encoding.maxBitrate, (kind === 'video' ? videoOut : audioOut) * 1000);
        if (kind === 'video') assert.equal(encoding.maxFramerate, 15);
      }
    }
  }));
  await applySenderProfile({getSenders: () => senders}, profile);
}
console.log('Eight effective profile and sender cases passed, plus missing and null profiles.');
