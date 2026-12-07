import fs from 'fs';
import path from 'path';

export interface StorageProvider {
  upload(fileBuffer: Buffer, fileName: string, mimeType: string): Promise<{ storagePath: string; url: string }>;
  download(storagePath: string): Promise<Buffer>;
  delete(storagePath: string): Promise<boolean>;
  exists(storagePath: string): Promise<boolean>;
}

export class LocalStorageProvider implements StorageProvider {
  private baseDir: string;

  constructor(baseDir: string = './uploads') {
    this.baseDir = path.resolve(baseDir);
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async upload(fileBuffer: Buffer, fileName: string, mimeType: string): Promise<{ storagePath: string; url: string }> {
    const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const targetPath = path.join(this.baseDir, uniqueName);
    
    await fs.promises.writeFile(targetPath, fileBuffer);

    return {
      storagePath: targetPath,
      url: `/api/v1/files/download/${encodeURIComponent(uniqueName)}`,
    };
  }

  async download(storagePath: string): Promise<Buffer> {
    if (!fs.existsSync(storagePath)) {
      throw new Error(`File not found at path: ${storagePath}`);
    }
    return fs.promises.readFile(storagePath);
  }

  async delete(storagePath: string): Promise<boolean> {
    try {
      if (fs.existsSync(storagePath)) {
        await fs.promises.unlink(storagePath);
        return true;
      }
      return false;
    } catch (err) {
      console.error(`Failed to delete file at ${storagePath}:`, err);
      return false;
    }
  }

  async exists(storagePath: string): Promise<boolean> {
    return fs.existsSync(storagePath);
  }
}
