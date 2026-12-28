// Feeds fragmented MP4 chunks into a <video> and keeps playback close to live.
const STALL_MS = 25000;

export function attachStream({ video, start, onPlaying, onBlocked, onUnsupported, onError }) {
  // iPhone Safari only has ManagedMediaSource
  const Source = window.ManagedMediaSource || window.MediaSource;
  if (!Source) {
    onError("Is browser mein live video nahi chalta");
    return () => {};
  }
  const media = new Source();
  video.disableRemotePlayback = true;
  const url = URL.createObjectURL(media);
  const queue = [];
  let buffer = null;
  let stop = null;
  let closed = false;
  let watchdog = null;
  let received = false;
  let blocked = false;

  // some browsers ignore autoplay, so ask for playback and offer a tap when refused
  const play = () => {
    video.muted = true;
    video.play()?.catch((e) => {
      if (closed || e.name !== "NotAllowedError") return;
      blocked = true;
      onBlocked();
    });
  };
  // never leave the tile on "connecting" forever
  const stalled = () => {
    if (closed || blocked || document.hidden) return;
    if (received) onUnsupported();
    else onError("Camera se video data nahi aa raha");
  };
  const playing = () => {
    clearTimeout(watchdog);
    blocked = false;
    onPlaying();
  };

  const pump = () => {
    if (closed || !buffer || buffer.updating || !queue.length) return;
    try {
      buffer.appendBuffer(queue.shift());
    } catch {
      onError("Video ruk gaya");
    }
  };

  const onUpdate = () => {
    if (video.paused && !blocked && !document.hidden) play();
    const ranges = buffer.buffered;
    if (closed || !ranges.length) return pump();
    const from = ranges.start(0);
    const end = ranges.end(ranges.length - 1);
    if (video.currentTime < from || end - video.currentTime > 3) video.currentTime = Math.max(from, end - 0.5);
    if (!buffer.updating && video.currentTime - from > 20) return buffer.remove(from, video.currentTime - 10);
    return pump();
  };

  const onMessage = (msg) => {
    if (closed) return;
    if (msg.type === "error") return onError(msg.message);
    if (msg.type === "init") {
      if (!Source.isTypeSupported(msg.mime)) return onUnsupported();
      buffer = media.addSourceBuffer(msg.mime);
      buffer.addEventListener("updateend", onUpdate);
    }
    received = true;
    queue.push(msg.chunk);
    return pump();
  };

  video.addEventListener("playing", playing);
  media.addEventListener("sourceopen", () => {
    if (closed) return;
    stop = start(onMessage);
    watchdog = setTimeout(stalled, STALL_MS);
  }, { once: true });
  video.src = url;

  return () => {
    closed = true;
    clearTimeout(watchdog);
    stop?.();
    video.removeEventListener("playing", playing);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  };
}
