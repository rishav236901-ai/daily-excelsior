import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import {
  FileText,
  Download,
  Trash2,
  ExternalLink,
  Loader2,
  Copy,
  Megaphone,
  Calendar
} from 'lucide-react';

interface Report {
  fileId: string;
  filename: string;
  issueDate: string;
  createdAt: string;
  summary: {
    totalNewsTakes: number;
    duplicateNewsTakes: number;
    totalAdvertisements: number;
    datelineIssues: number;
  };
}

export function Reports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/reports`);
      if (response.data.success) {
        setReports(response.data.reports);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const deleteReport = async (fileId: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return;

    try {
      await axios.delete(`${API_BASE_URL}/reports/${fileId}`);
      setReports(reports.filter(r => r.fileId !== fileId));
    } catch (err) {
      console.error('Failed to delete report:', err);
    }
  };

  const exportReport = async (fileId: string, format: 'json' | 'csv') => {
    try {
      const response = await axios.get(`${API_BASE_URL}/reports/${fileId}/export/${format}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `daily_excelsior_analysis_${fileId}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analysis Reports</h1>
        <p className="text-gray-600 mt-1">
          View and manage all newspaper analysis reports
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No reports yet</h3>
          <p className="text-gray-500 mt-1 mb-4">
            Upload a PDF to generate your first analysis report
          </p>
          <Link to="/upload" className="btn-primary">
            Upload PDF
          </Link>
        </div>
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="table-header">Filename</th>
                  <th className="table-header">Issue Date</th>
                  <th className="table-header">News Articles</th>
                  <th className="table-header">Duplicates</th>
                  <th className="table-header">Advertisements</th>
                  <th className="table-header">Issues</th>
                  <th className="table-header">Created</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {reports.map((report) => (
                  <tr key={report.fileId} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span className="font-medium">{report.filename}</span>
                      </div>
                    </td>
                    <td className="table-cell">
                      {new Date(report.issueDate).toLocaleDateString()}
                    </td>
                    <td className="table-cell">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-4 w-4 text-blue-500" />
                        {report.summary.totalNewsTakes}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center gap-1 ${
                        report.summary.duplicateNewsTakes > 0 ? 'text-yellow-600' : 'text-green-600'
                      }`}>
                        <Copy className="h-4 w-4" />
                        {report.summary.duplicateNewsTakes}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className="inline-flex items-center gap-1">
                        <Megaphone className="h-4 w-4 text-green-500" />
                        {report.summary.totalAdvertisements}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center gap-1 ${
                        report.summary.datelineIssues > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        <Calendar className="h-4 w-4" />
                        {report.summary.datelineIssues}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/analysis/${report.fileId}`}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600"
                          title="View Report"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => exportReport(report.fileId, 'json')}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600"
                          title="Export JSON"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteReport(report.fileId)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
