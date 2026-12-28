// Feeds fragmented MP4 chunks into a <video> and keeps playback close to live.
export function attachStream({ video, start, onPlaying, onUnsupported, onError }) {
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

  const pump = () => {
    if (closed || !buffer || buffer.updating || !queue.length) return;
    try {
      buffer.appendBuffer(queue.shift());
    } catch {
      onError("Video ruk gaya");
    }
  };

  const onUpdate = () => {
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
    queue.push(msg.chunk);
    return pump();
  };

  video.addEventListener("playing", onPlaying);
  media.addEventListener("sourceopen", () => { if (!closed) stop = start(onMessage); }, { once: true });
  video.src = url;

  return () => {
    closed = true;
    stop?.();
    video.removeEventListener("playing", onPlaying);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  };
}
