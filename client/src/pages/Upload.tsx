import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import {
  UploadCloud,
  FileText,
  X,
  AlertCircle,
  CheckCircle,
  Loader2,
  Calendar,
  FileType
} from 'lucide-react';

export function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [issueDate, setIssueDate] = useState<string>('');
  const [expectedPages, setExpectedPages] = useState<string>('12');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<any>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      if (selectedFile.type === 'application/pdf' || selectedFile.name.endsWith('.pdf')) {
        setFile(selectedFile);
        setError(null);
      } else {
        setError('Please upload a PDF file');
      }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: false
  });

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a PDF file');
      return;
    }

    if (!issueDate) {
      setError('Please select the issue date');
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('issueDate', issueDate);
    formData.append('expectedPages', expectedPages);

    try {
      const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        }
      });

      if (response.data.success) {
        setUploadResult(response.data);
        // Save to local storage for persistence
        const savedReports = JSON.parse(localStorage.getItem('reports') || '[]');
        savedReports.unshift({
          fileId: response.data.fileId,
          filename: response.data.filename,
          issueDate: response.data.issueDate,
          timestamp: new Date().toISOString(),
          summary: response.data.summary
        });
        localStorage.setItem('reports', JSON.stringify(savedReports.slice(0, 20)));

        // Navigate to analysis page after a short delay
        setTimeout(() => {
          navigate(`/analysis/${response.data.fileId}`);
        }, 2000);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setError(null);
    setUploadResult(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900">Upload Newspaper PDF</h1>
        <p className="mt-2 text-gray-600">
          Upload a Daily Excelsior PDF (12-20 pages) for AI-powered analysis
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
          <div>
            <h3 className="font-medium text-red-900">Error</h3>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Upload Success */}
      {uploadResult && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-medium text-green-900">Upload Successful!</h3>
            <p className="text-sm text-green-700 mt-1">
              Analyzed {uploadResult.summary.totalNewsTakes} news articles and{' '}
              {uploadResult.summary.totalAdvertisements} advertisements.
              Redirecting to analysis...
            </p>
          </div>
        </div>
      )}

      {/* File Drop Zone */}
      {!file ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
            isDragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-lg font-medium text-gray-900">
            {isDragActive ? 'Drop the PDF here' : 'Drag & drop your PDF here'}
          </p>
          <p className="text-sm text-gray-500 mt-2">or click to browse files</p>
          <p className="text-xs text-gray-400 mt-4">Maximum file size: 100MB</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <FileText className="h-8 w-8 text-red-600" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-gray-900 truncate">{file.name}</h3>
              <p className="text-sm text-gray-500 mt-1">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
            {!uploading && (
              <button
                onClick={clearFile}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            )}
          </div>

          {/* Upload Progress */}
          {uploading && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-600">
                  {uploadProgress < 100 ? 'Uploading...' : 'Processing with AI...'}
                </span>
                <span className="text-gray-900 font-medium">{uploadProgress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              {uploadProgress === 100 && (
                <div className="flex items-center gap-2 mt-2 text-sm text-primary-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Gemini AI is analyzing content for duplicates and categorizing ads...</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Configuration Form */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">Issue Configuration</h2>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="h-4 w-4 inline mr-2" />
              Issue Date *
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              The date when this newspaper issue was published
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <FileType className="h-4 w-4 inline mr-2" />
              Expected Pages
            </label>
            <select
              value={expectedPages}
              onChange={(e) => setExpectedPages(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="12">12 pages</option>
              <option value="16">16 pages</option>
              <option value="20">20 pages</option>
              <option value="24">24 pages</option>
            </select>
          </div>
        </div>
      </div>

      {/* Analysis Preview */}
      {file && !uploading && !uploadResult && (
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">What will be analyzed</h2>
          </div>
          <div className="card-body">
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">Duplicate News Detection</p>
                  <p className="text-sm text-gray-500">
                    AI will semantically compare all news articles to find exact or near-duplicates
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">Advertisement Categorization</p>
                  <p className="text-sm text-gray-500">
                    Ads will be classified into categories like Real Estate, Jobs, Education, etc.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">Dateline Validation</p>
                  <p className="text-sm text-gray-500">
                    Check that page folios and article datelines match the issue date
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button
          onClick={handleUpload}
          disabled={!file || uploading || !issueDate}
          className="btn-primary flex-1 flex items-center justify-center gap-2"
        >
          {uploading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <UploadCloud className="h-5 w-5" />
              Upload & Analyze
            </>
          )}
        </button>
        <button
          onClick={() => navigate('/')}
          className="btn-secondary"
          disabled={uploading}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
