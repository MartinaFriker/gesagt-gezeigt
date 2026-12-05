// Own photos for words, stored only on this device.
export function createPhotos(kv) {
  const urls = new Map();
  return {
    async add(blob) {
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await kv.set(id, blob);
      return id;
    },
    async url(id) {
      if (urls.has(id)) return urls.get(id);
      const blob = await kv.get(id);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      urls.set(id, url);
      return url;
    },
    async remove(id) {
      const url = urls.get(id);
      if (url) URL.revokeObjectURL(url);
      urls.delete(id);
      await kv.del(id);
    },
  };
}

// Centre-crops an image file to a square JPEG (browser only).
export async function squareJpeg(file, size = 600) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(size, side);
  canvas.getContext('2d').drawImage(bitmap, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.85));
}
