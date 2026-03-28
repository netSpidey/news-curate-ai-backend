import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export interface SavedFile {
  fileName: string;
  absolutePath: string;
  publicUrl: string;
}

export async function saveBase64PngImage(base64Data: string): Promise<SavedFile> {
  const uploadsDirectory = path.resolve(process.cwd(), 'uploads', 'generated-images');
  await mkdir(uploadsDirectory, { recursive: true });

  const fileName = `${randomUUID()}.png`;
  const absolutePath = path.join(uploadsDirectory, fileName);
  await writeFile(absolutePath, Buffer.from(base64Data, 'base64'));

  return {
    fileName,
    absolutePath,
    publicUrl: `/uploads/generated-images/${fileName}`
  };
}
