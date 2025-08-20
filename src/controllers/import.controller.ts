import { Request, Response } from 'express';
import { ImportService } from '../services/import.service';
import multer from 'multer';
import * as fs from 'fs';

const upload = multer({
  dest: './uploads/',
  limits: { fileSize: 100 * 1024 * 1024 }
});

export class ImportController {
  constructor(private importService: ImportService) {}
  
  async initializeDatabase(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }
      
      await this.importService.initializeFromSQLite(req.file.path);
      
      const isValid = await this.importService.validateDatabase();
      if (!isValid) {
        res.status(400).json({ error: 'Invalid database file' });
        return;
      }
      
      fs.unlinkSync(req.file.path);
      
      res.json({ message: 'Database initialized successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Import failed' });
    }
  }
}

export const uploadMiddleware = upload.single('database');