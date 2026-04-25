# Daily Excelsior - Newspaper Proofing System

**Copyright Rishav Thappa**

An AI-powered web application for newspaper proofing that detects duplicate news articles, categorizes advertisements, and validates datelines in Daily Excelsior newspaper PDFs.

## Features

- **PDF Upload & Processing**: Upload 12-20 page newspaper PDFs
- **AI-Powered Duplicate Detection**: Uses Google Gemini AI for semantic analysis to find exact and near-duplicate news articles
- **Advertisement Categorization**: Automatically classifies ads into categories (Real Estate, Jobs, Education, Health, etc.)
- **Dateline Validation**: Checks page folios and article datelines for correct dates
- **Comprehensive Reports**: View detailed analysis with charts and statistics
- **Export Capabilities**: Export reports in JSON and CSV formats

## Technology Stack

- **Frontend**: React + TypeScript + Tailwind CSS + Vite
- **Backend**: Node.js + Express + TypeScript
- **AI**: Google Gemini AI API
- **PDF Processing**: pdf-parse, pdf2pic, Tesseract.js (OCR)

## Prerequisites

- Node.js 18+ 
- Google Gemini AI API Key (get from https://makersuite.google.com/app/apikey)

## Installation

1. **Clone the repository**:
```bash
cd "Daily excelsior proofing"
```

2. **Install dependencies**:
```bash
npm run install:all
```

3. **Configure environment variables**:
```bash
cp .env.example .env
```
Edit `.env` and add your Gemini API key:
```
GEMINI_API_KEY=your_gemini_api_key_here
```

## Running the Application

### Development Mode
```bash
npm run dev
```
This starts both the backend server (port 3001) and the frontend dev server (port 5173).

### Production Build
```bash
npm run build
npm start
```

## Usage

1. Open the application in your browser (http://localhost:5173 in development)
2. Click "Upload PDF" in the sidebar
3. Select your Daily Excelsior PDF file (12-20 pages)
4. Enter the issue date
5. Click "Upload & Analyze"
6. The AI will analyze the PDF and detect:
   - Duplicate or similar news articles
   - Advertisements by category
   - Dateline inconsistencies
7. View the detailed report with visualizations
8. Export results in JSON or CSV format

## AI Analysis Features

### Duplicate News Detection
- Uses semantic similarity (not just text matching)
- Detects exact duplicates (same story, same details)
- Finds near-duplicates (same story, different presentation)
- Identifies related stories for cross-referencing

### Advertisement Categories
- Real Estate (For Sale, For Rent, Land)
- Jobs & Employment (Recruitment, Wanted, Careers)
- Education (Admissions, Courses, Institutes)
- Health & Medical (Hospitals, Clinics, Medicines)
- Automobile (Vehicles, Sales, Services)
- Business Services (Commercial, Professional)
- Personal Announcements (Obituaries, Birthdays, Weddings)
- Government & Tenders (Notices, Tenders)
- Matrimonial (Bride/Groom Wanted)
- Lost & Found

### Dateline Validation
- Verifies issue date appears in page folios
- Checks article datelines match issue date
- Validates "tomorrow/next day" references in page folios
- Flags wrong or missing dates

## API Endpoints

### Upload
- `POST /api/upload` - Upload and analyze PDF

### Analysis
- `GET /api/analysis/news-duplicates` - Analyze news for duplicates
- `POST /api/analysis/advertisements` - Categorize advertisements
- `POST /api/analysis/datelines` - Validate datelines

### Reports
- `GET /api/reports` - List all reports
- `GET /api/reports/:fileId` - Get specific report
- `GET /api/reports/:fileId/export/json` - Export as JSON
- `GET /api/reports/:fileId/export/csv` - Export as CSV
- `DELETE /api/reports/:fileId` - Delete report

## Project Structure

```
├── server/                 # Backend API
│   ├── index.ts           # Entry point
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   │   ├── pdfProcessor.ts
│   │   ├── geminiService.ts
│   │   ├── duplicateDetector.ts
│   │   ├── adCategorizer.ts
│   │   └── analysisService.ts
│   └── types/             # TypeScript types
├── client/                 # Frontend React app
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable components
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── index.html
├── uploads/               # Uploaded PDFs
├── temp/                  # Temporary files
└── package.json
```

## License

Copyright Rishav Thappa. All rights reserved.

## Support

For support or questions, please contact the developer.

---

**Developed for Daily Excelsior Newspaper Agency**
