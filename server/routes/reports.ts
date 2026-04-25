import express from 'express';
import path from 'path';
import fs from 'fs-extra';
import { exportReportToJSON, exportReportToCSV } from '../services/analysisService.js';

const router = express.Router();

// Get report by file ID
router.get('/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    const tempDir = path.join(process.cwd(), 'temp');
    const reportFile = path.join(tempDir, `${fileId}_report.json`);

    if (await fs.pathExists(reportFile)) {
      const report = await fs.readJson(reportFile);
      res.json({
        success: true,
        report
      });
    } else {
      res.status(404).json({ error: 'Report not found' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Export report to JSON
router.get('/:fileId/export/json', async (req, res) => {
  try {
    const { fileId } = req.params;
    const tempDir = path.join(process.cwd(), 'temp');
    const reportFile = path.join(tempDir, `${fileId}_report.json`);

    if (await fs.pathExists(reportFile)) {
      const report = await fs.readJson(reportFile);
      const jsonExport = exportReportToJSON(report);
      
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="daily_excelsior_analysis_${fileId}.json"`);
      res.send(jsonExport);
    } else {
      res.status(404).json({ error: 'Report not found' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Export report to CSV
router.get('/:fileId/export/csv', async (req, res) => {
  try {
    const { fileId } = req.params;
    const tempDir = path.join(process.cwd(), 'temp');
    const reportFile = path.join(tempDir, `${fileId}_report.json`);

    if (await fs.pathExists(reportFile)) {
      const report = await fs.readJson(reportFile);
      const csvExport = exportReportToCSV(report);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="daily_excelsior_analysis_${fileId}.csv"`);
      res.send(csvExport);
    } else {
      res.status(404).json({ error: 'Report not found' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// List all reports
router.get('/', async (req, res) => {
  try {
    const tempDir = path.join(process.cwd(), 'temp');
    const files = await fs.readdir(tempDir);
    
    const reports = [];
    for (const file of files) {
      if (file.endsWith('_report.json')) {
        const fileId = file.replace('_report.json', '');
        const reportPath = path.join(tempDir, file);
        const stats = await fs.stat(reportPath);
        
        try {
          const report = await fs.readJson(reportPath);
          reports.push({
            fileId,
            filename: report.filename,
            issueDate: report.issueDate,
            createdAt: stats.mtime,
            summary: report.summary
          });
        } catch {
          // Skip invalid reports
        }
      }
    }

    // Sort by creation date (newest first)
    reports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      success: true,
      reports
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete report
router.delete('/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    const tempDir = path.join(process.cwd(), 'temp');
    
    const filesToDelete = [
      `${fileId}_report.json`,
      `${fileId}_status.json`
    ];

    for (const file of filesToDelete) {
      const filePath = path.join(tempDir, file);
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath);
      }
    }

    res.json({
      success: true,
      message: 'Report deleted successfully'
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export { router as reportsRouter };
