/** Android publishes downloaded media through MediaStore. Other platforms use the existing exporter. */
export async function saveFileToGallery(
  _uri: string,
  _fileName: string,
  _mimeType: string | null,
): Promise<boolean> {
  return false;
}

export const savePreviewToGallery: ((uri: string) => Promise<void>) | null = null;
