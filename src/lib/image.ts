/**
 * บีบอัดรูปภาพฝั่งเบราว์เซอร์ก่อนอัปโหลดขึ้น Supabase Storage
 * ลดขนาดไฟล์จาก ~4MB (กล้องมือถือ) เหลือ ~150-350KB เพื่อประหยัดพื้นที่และโหลดไว
 */
export async function compressImage(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<{ blob: Blob; ext: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('ไม่สามารถสร้าง Canvas สำหรับบีบอัดรูปได้'));
        return;
      }

      // เติมพื้นหลังขาวเผื่อรูป PNG โปร่งใส
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('ไม่สามารถบีบอัดรูปภาพได้'));
            return;
          }
          resolve({ blob, ext: 'jpg' });
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ไม่สามารถเปิดไฟล์รูปภาพนี้ได้'));
    };

    img.src = objectUrl;
  });
}
