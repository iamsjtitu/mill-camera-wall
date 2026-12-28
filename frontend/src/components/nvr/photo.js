import { api } from "@/api";

// Adds a strip under the picture so the name and time never cover a face or number plate.
export async function stampPhoto(source, name, at) {
  const size = Math.max(11, Math.round(source.width / 48));
  const strip = Math.round(size * 1.9);
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height + strip;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, source.height, canvas.width, strip);
  ctx.fillStyle = "#fff";
  ctx.font = `600 ${size}px "Segoe UI", "Nirmala UI", sans-serif`;
  ctx.textBaseline = "middle";
  const pad = Math.round(size / 2);
  ctx.fillText(`${name}  |  ${at.toLocaleString("en-IN")}`, pad, source.height + strip / 2, canvas.width - pad * 2);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function takePhoto(camera) {
  const at = new Date();
  const bytes = await api.grabFrame(camera.id);
  const frame = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
  return api.savePhoto(camera.id, await stampPhoto(frame, camera.name, at), false);
}
