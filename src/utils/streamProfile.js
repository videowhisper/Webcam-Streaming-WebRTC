export const FREE_PROFILE=Object.freeze({width:640,height:360,framerate:15,videoBitrate:750,audioBitrate:32});
// The Free capture size and frame rate stay fixed. A transport may require a lower bitrate.
function boundedBitrate(value, maximum) {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim()))) {
    return maximum;
  }
  const kbps = Math.floor(Number(value));
  return Number.isFinite(kbps) && kbps > 0 ? Math.min(kbps, maximum) : maximum;
}

export function normalizeStream(stream) {
  return {
    ...FREE_PROFILE,
    videoBitrate: boundedBitrate(stream?.videoBitrate, FREE_PROFILE.videoBitrate),
    audioBitrate: boundedBitrate(stream?.audioBitrate, FREE_PROFILE.audioBitrate),
  };
}
export async function applySenderProfile(connection, profile) {
 await Promise.all(connection.getSenders().map(async sender => {
  if (!sender.track) return;
  const params=sender.getParameters(); if(!params.encodings?.length) params.encodings=[{}];
  for(const encoding of params.encodings) {
   encoding.maxBitrate=(sender.track.kind==='audio'?profile.audioBitrate:profile.videoBitrate)*1000;
   if(sender.track.kind==='video') { encoding.maxFramerate=profile.framerate; const actual=sender.track.getSettings();encoding.scaleResolutionDownBy=Math.max(1,(actual.width||profile.width)/profile.width,(actual.height||profile.height)/profile.height); }
  }
  await sender.setParameters(params);
 }));
}

export async function acquireMedia(devices,constraints) {
 try {return await devices.getUserMedia(constraints);} catch(error) {
  if(error.name!=='OverconstrainedError'||!constraints.video||error.constraint==='deviceId')throw error;
  const video={...constraints.video};for(const key of ['width','height','frameRate'])if(video[key]&&typeof video[key]==='object')video[key]={ideal:video[key].ideal};
  return devices.getUserMedia({...constraints,video});
 }
}
