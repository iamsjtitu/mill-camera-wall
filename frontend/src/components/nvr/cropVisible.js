// Copies the part of the video visible in the zoomed frame, at the camera's own resolution.
export function cropVisible(frame, view) {
  // the sharp picture, once playing, lies above the grid one
  const video = Array.from(frame.querySelectorAll("video")).filter((v) => v.videoWidth && !v.closest("[data-waiting]")).pop();
  if (!video?.videoWidth) throw new Error("Video abhi chal nahi rahi");
  const { width, height } = frame.getBoundingClientRect();
  // the video is letterboxed (object-contain) inside the frame
  const fit = Math.min(width / video.videoWidth, height / video.videoHeight);
  const offX = (width - video.videoWidth * fit) / 2;
  const offY = (height - video.videoHeight * fit) / 2;
  const left = Math.max(-view.x / view.scale, offX);
  const top = Math.max(-view.y / view.scale, offY);
  const right = Math.min((width - view.x) / view.scale, width - offX);
  const bottom = Math.min((height - view.y) / view.scale, height - offY);
  if (right <= left || bottom <= top) throw new Error("Is hisse mein picture nahi hai");

  const canvas = document.createElement("canvas");
  canvas.width = Math.round((right - left) / fit);
  canvas.height = Math.round((bottom - top) / fit);
  canvas.getContext("2d").drawImage(video, (left - offX) / fit, (top - offY) / fit,
    canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  return canvas;
}
