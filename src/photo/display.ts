import sharp from 'sharp';
import type { Photo } from '.';

// Display copies only: editors and mutations still read the original blur data
// from the database. Never fetch the full photo to build a placeholder.
export const preparePhotoForDisplay = async (photo: Photo): Promise<Photo> => {
  if (!photo.blurData) { return photo; }

  let blurData: string | undefined;
  try {
    const base64 = photo.blurData.match(/^data:image\/[^;]+;base64,(.+)$/)?.[1];
    if (base64) {
      const bytes = await sharp(Buffer.from(base64, 'base64'))
        .rotate()
        .resize(10, 10, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 40 })
        .toBuffer();
      blurData = `data:image/webp;base64,${bytes.toString('base64')}`;
    }
  } catch {
    // Invalid legacy data uses the image component's existing themed fallback.
  }
  return { ...photo, blurData };
};

export const preparePhotosForDisplay = (photos: Photo[]) =>
  Promise.all(photos.map(preparePhotoForDisplay));
