import express from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs-extra';
import { processPDF } from '../services/pdfProcessor.js';
import { generateAnalysisReport } from '../services/analysisService.js';

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    fs.ensureDirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}_${file.originalname}`;
    cb(null, uniqueName);
  }
});

// File filter for PDFs
const fileFilter = (req: any, file: any, cb: any) => {
  if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size
    files: 1
  }
});

// Upload and process PDF endpoint
router.post('/', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    const { issueDate, expectedPages } = req.body;
    
    if (!issueDate) {
      return res.status(400).json({ error: 'Issue date is required' });
    }

    console.log(`📄 Processing PDF: ${req.file.originalname}`);
    console.log(`📅 Issue Date: ${issueDate}`);
    console.log(`📊 Expected Pages: ${expectedPages || 'Not specified'}`);

    // Process the PDF
    const pdfData = await processPDF(req.file.path, {
      issueDate: new Date(issueDate),
      expectedPages: expectedPages ? parseInt(expectedPages) : undefined
    });

    // Generate comprehensive analysis
    const analysisReport = await generateAnalysisReport(pdfData);

    const result = {
      success: true,
      fileId: pdfData.fileId,
      filename: req.file.originalname,
      issueDate,
      totalPages: pdfData.totalPages,
      processingTime: pdfData.processingTime,
      summary: {
        totalNewsTakes: analysisReport.newsArticles.length,
        duplicateNewsTakes: analysisReport.duplicates.length,
        totalAdvertisements: analysisReport.advertisements.length,
        datelineIssues: analysisReport.datelineIssues.length,
        adCategories: analysisReport.adCategories
      },
      report: analysisReport
    };

    res.json(result);

  } catch (error: any) {
    console.error('Upload processing error:', error);
    res.status(500).json({
      error: 'Failed to process PDF',
      message: error.message,
      details: error.stack
    });
  }
});

// Get upload status
router.get('/status/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    const tempDir = path.join(process.cwd(), 'temp');
    const statusFile = path.join(tempDir, `${fileId}_status.json`);

    if (await fs.pathExists(statusFile)) {
      const status = await fs.readJson(statusFile);
      res.json(status);
    } else {
      res.status(404).json({ error: 'Upload not found' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export { router as uploadRouter };
