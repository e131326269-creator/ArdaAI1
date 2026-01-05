
export async function compressImage(base64Str: string, maxWidth: number = 2048, maxHeight: number = 2048): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Boyutlandırma mantığı
      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Str); // Fallback
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      // Kaliteyi %85'e çekerek veri boyutunu dramatik şekilde düşürürüz
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = (e) => reject(e);
  });
}

export function isValidBase64Image(str: string): boolean {
  if (!str || typeof str !== 'string') return false;
  return str.startsWith('data:image/');
}
