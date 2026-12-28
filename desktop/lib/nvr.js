const MAX_CHANNELS = 64;
const BATCH = 4;
const MAX_MISSES = 8;

// Tries DVR/NVR channels in order; test(channel) resolves when that channel gives video.
async function findChannels(test) {
  const found = [];
  let misses = 0;
  try {
    // channel 1 goes alone so a wrong password is not retried and does not lock the DVR
    await test(1);
    found.push(1);
  } catch (e) {
    if (/password galat/i.test(e.message)) throw e;
    misses = 1;
  }
  for (let start = 2; start <= MAX_CHANNELS && misses < MAX_MISSES; start += BATCH) {
    const channels = Array.from({ length: Math.min(BATCH, MAX_CHANNELS - start + 1) }, (_, i) => start + i);
    const results = await Promise.all(channels.map((ch) => test(ch).then(() => true, () => false)));
    channels.forEach((ch, i) => {
      if (results[i]) found.push(ch);
      misses = results[i] ? 0 : misses + 1;
    });
  }
  if (!found.length) throw new Error("Koi channel nahi mila - camera company, username aur password check karein");
  return found;
}

module.exports = { findChannels };
