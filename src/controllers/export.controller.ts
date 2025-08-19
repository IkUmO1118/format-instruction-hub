import { Request, Response } from 'express';
import { ExportService } from '../services/export.service';
import * as fs from 'fs';
import * as path from 'path';

export class ExportController {
  constructor(private exportService: ExportService) {}
  
  async exportData(req: Request, res: Response): Promise<void> {
    try {
      const exportType = req.body.export_type || 'public';
      console.log('Starting export with type:', exportType);
      
      const filepath = await this.exportService.exportToSQLite(exportType);
      console.log('Export completed, file path:', filepath);
      
      // Check if file exists and is readable
      if (!fs.existsSync(filepath)) {
        throw new Error(`Export file not found: ${filepath}`);
      }
      
      const stats = fs.statSync(filepath);
      console.log('Export file size:', stats.size);
      
      const filename = path.basename(filepath);
      res.setHeader('Content-Type', 'application/x-sqlite3');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', stats.size.toString());
      
      const stream = fs.createReadStream(filepath);
      
      // Set up error handling
      stream.on('error', (error) => {
        console.error('Stream error:', error);
        if (!res.headersSent) {
          res.status(500).json({ error: 'File streaming failed' });
        }
        // Clean up file on error
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
      });
      
      // Clean up file after successful streaming
      res.on('finish', () => {
        console.log('Response finished, cleaning up file');
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
      });
      
      res.on('error', (error) => {
        console.error('Response error:', error);
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
      });
      
      // Start streaming
      stream.pipe(res);
    } catch (error) {
      console.error('Export failed with error:', error);
      res.status(500).json({ error: 'Export failed' });
    }
  }
}