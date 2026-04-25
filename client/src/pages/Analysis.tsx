import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import {
  ArrowLeft,
  FileText,
  Copy,
  Megaphone,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Download,
  Loader2,
  ChevronDown,
  ChevronUp,
  ExternalLink
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export function Analysis() {
  const { fileId } = useParams<{ fileId: string }>();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState({
    duplicates: true,
    ads: true,
    datelines: true
  });

  useEffect(() => {
    if (fileId) {
      fetchReport();
    }
  }, [fileId]);

  const fetchReport = async () => {
    try {
      const response = await axios.get(`/api/reports/${fileId}`);
      if (response.data.success) {
        setReport(response.data.report);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format: 'json' | 'csv') => {
    try {
      const response = await axios.get(`${API_BASE_URL}/analysis/${fileId}/duplicates/${format}`, {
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

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-red-900">Error Loading Report</h2>
          <p className="text-red-700 mt-2">{error}</p>
          <Link to="/" className="btn-primary mt-4 inline-block">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!report) return null;

  const adCategoryData = Object.entries(report.summary.adCategories || {}).map(([name, value]) => ({
    name,
    value
  }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Analysis Report</h1>
          <p className="text-gray-600 mt-1">
            {report.filename} • {new Date(report.issueDate).toLocaleDateString()}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportReport('json')}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            JSON
          </button>
          <button
            onClick={() => exportReport('csv')}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            CSV
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="stat-value">{report.summary.totalNewsTakes}</p>
              <p className="stat-label">News Articles</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${report.summary.duplicateNewsTakes > 0 ? 'bg-yellow-100' : 'bg-green-100'}`}>
              <Copy className={`h-5 w-5 ${report.summary.duplicateNewsTakes > 0 ? 'text-yellow-600' : 'text-green-600'}`} />
            </div>
            <div>
              <p className="stat-value">{report.summary.duplicateNewsTakes}</p>
              <p className="stat-label">Duplicates</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Megaphone className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="stat-value">{report.summary.totalAdvertisements}</p>
              <p className="stat-label">Advertisements</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${report.summary.datelineIssues > 0 ? 'bg-red-100' : 'bg-green-100'}`}>
              <Calendar className={`h-5 w-5 ${report.summary.datelineIssues > 0 ? 'text-red-600' : 'text-green-600'}`} />
            </div>
            <div>
              <p className="stat-value">{report.summary.datelineIssues}</p>
              <p className="stat-label">Date Issues</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {adCategoryData.length > 0 && (
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">Ad Categories</h2>
            </div>
            <div className="card-body">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={adCategoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {adCategoryData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 space-y-2">
                {adCategoryData.map((cat, idx) => (
                  <div key={cat.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      />
                      <span className="text-sm text-gray-700">{cat.name}</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{cat.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Page Analysis</h2>
          </div>
          <div className="card-body">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.pageAnalysis}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="pageNumber" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="newsCount" fill="#3b82f6" name="News" />
                  <Bar dataKey="adCount" fill="#10b981" name="Ads" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Duplicate News Section */}
      {report.duplicates?.length > 0 && (
        <div className="card">
          <button
            onClick={() => toggleSection('duplicates')}
            className="card-header w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Duplicate News Articles ({report.duplicates.length})
              </h2>
            </div>
            {expandedSections.duplicates ? (
              <ChevronUp className="h-5 w-5 text-gray-400" />
            ) : (
              <ChevronDown className="h-5 w-5 text-gray-400" />
            )}
          </button>
          {expandedSections.duplicates && (
            <div className="card-body">
              <div className="space-y-4">
                {report.duplicates.map((dup: any, index: number) => (
                  <div
                    key={index}
                    className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          dup.type === 'exact' ? 'bg-red-100 text-red-800' :
                          dup.type === 'near' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {dup.type === 'exact' ? 'Exact Duplicate' :
                           dup.type === 'near' ? 'Near Duplicate' : 'Related'}
                        </span>
                        <span className="ml-2 text-sm text-gray-500">
                          Similarity: {(dup.similarity * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <p className="text-xs text-gray-500 mb-1">Article 1</p>
                        <p className="font-medium text-gray-900 text-sm">{dup.article1Headline}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <p className="text-xs text-gray-500 mb-1">Article 2</p>
                        <p className="font-medium text-gray-900 text-sm">{dup.article2Headline}</p>
                      </div>
                    </div>
                    <p className="text-sm text-yellow-800 mt-3">
                      <AlertTriangle className="h-4 w-4 inline mr-1" />
                      {dup.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dateline Issues */}
      {report.datelineIssues?.length > 0 && (
        <div className="card">
          <button
            onClick={() => toggleSection('datelines')}
            className="card-header w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-red-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Dateline Issues ({report.datelineIssues.length})
              </h2>
            </div>
            {expandedSections.datelines ? (
              <ChevronUp className="h-5 w-5 text-gray-400" />
            ) : (
              <ChevronDown className="h-5 w-5 text-gray-400" />
            )}
          </button>
          {expandedSections.datelines && (
            <div className="card-body">
              <div className="space-y-3">
                {report.datelineIssues.map((issue: any, index: number) => (
                  <div
                    key={index}
                    className={`border rounded-lg p-4 ${
                      issue.severity === 'high' ? 'bg-red-50 border-red-200' :
                      issue.severity === 'medium' ? 'bg-yellow-50 border-yellow-200' :
                      'bg-blue-50 border-blue-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          Page {issue.pageNumber}: {issue.description}
                        </p>
                        {issue.found && (
                          <p className="text-sm text-gray-600 mt-1">
                            Found: {issue.found}
                          </p>
                        )}
                        <p className="text-sm text-gray-600">
                          Expected: {issue.expected}
                        </p>
                      </div>
                      <span className={`badge ${
                        issue.severity === 'high' ? 'badge-danger' :
                        issue.severity === 'medium' ? 'badge-warning' :
                        'badge-info'
                      }`}>
                        {issue.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* No Issues Banner */}
      {report.duplicates?.length === 0 && report.datelineIssues?.length === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
          <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-green-900">All Checks Passed!</h2>
          <p className="text-green-700 mt-1">
            No duplicate news articles or dateline issues were found in this issue.
          </p>
        </div>
      )}
    </div>
  );
}
