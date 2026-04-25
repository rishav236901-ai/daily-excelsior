import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import {
  FileText,
  ArrowLeft,
  CheckCircle,
  Loader2
} from 'lucide-react';

interface DuplicateReport {
  fileId: string;
  filename: string;
  issueDate: string;
  duplicates: Array<{
    article1Headline: string;
    article2Headline: string;
    similarity: number;
    type: string;
    recommendation: string;
  }>;
}

export function DuplicateNews() {
  const [reports, setReports] = useState<DuplicateReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReportsWithDuplicates();
  }, []);

  const fetchReportsWithDuplicates = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/analysis/duplicates`);
      if (response.data.success) {
        const reportsWithDuplicates = response.data.reports.filter(
          (r: any) => r.summary.duplicateNewsTakes > 0
        );
        setReports(reportsWithDuplicates);
      }
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'exact':
        return <span className="badge-danger">Exact Duplicate</span>;
      case 'near':
        return <span className="badge-warning">Near Duplicate</span>;
      case 'related':
        return <span className="badge-info">Related</span>;
      default:
        return <span className="badge">{type}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Duplicate News Detection</h1>
          <p className="text-gray-600 mt-1">
            AI-powered semantic duplicate detection using Gemini
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No Duplicates Found!</h3>
          <p className="text-gray-500 mt-1">
            All analyzed newspaper issues are clean with no duplicate news articles.
          </p>
          <Link to="/upload" className="btn-primary mt-4 inline-block">
            Analyze New Issue
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {reports.map((report) => (
            <div key={report.fileId} className="card">
              <div className="card-header flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary-600" />
                  <div>
                    <h2 className="font-semibold text-gray-900">{report.filename}</h2>
                    <p className="text-sm text-gray-500">
                      {new Date(report.issueDate).toLocaleDateString()} • {report.duplicates.length} duplicates found
                    </p>
                  </div>
                </div>
                <Link
                  to={`/analysis/${report.fileId}`}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View Full Report
                </Link>
              </div>
              <div className="card-body">
                <div className="space-y-4">
                  {report.duplicates.map((dup, idx) => (
                    <div
                      key={idx}
                      className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between mb-3">
                        {getTypeBadge(dup.type)}
                        <span className="text-sm font-medium text-gray-600">
                          Similarity: {(dup.similarity * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                          <p className="text-xs text-gray-500 mb-1">Article 1</p>
                          <p className="font-medium text-gray-900">{dup.article1Headline}</p>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                          <p className="text-xs text-gray-500 mb-1">Article 2</p>
                          <p className="font-medium text-gray-900">{dup.article2Headline}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                        <p className="text-sm text-yellow-800">{dup.recommendation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
