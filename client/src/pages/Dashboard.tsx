import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Copy,
  Megaphone,
  AlertCircle,
  ArrowRight,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

interface RecentReport {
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

export function Dashboard() {
  const [recentReports, setRecentReports] = useState<RecentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAnalyzed: 0,
    totalDuplicates: 0,
    totalAds: 0,
    totalIssues: 0
  });

  useEffect(() => {
    fetchRecentReports();
  }, []);

  const fetchRecentReports = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/reports`);
      if (response.data.success) {
        setRecentReports(response.data.reports.slice(0, 5));
        
        // Calculate stats
        const reports = response.data.reports;
        setStats({
          totalAnalyzed: reports.length,
          totalDuplicates: reports.reduce((sum: number, r: RecentReport) => sum + r.summary.duplicateNewsTakes, 0),
          totalAds: reports.reduce((sum: number, r: RecentReport) => sum + r.summary.totalAdvertisements, 0),
          totalIssues: reports.reduce((sum: number, r: RecentReport) => sum + r.summary.datelineIssues, 0)
        });
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (issues: number, duplicates: number) => {
    if (issues > 0 || duplicates > 0) {
      return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
    return <CheckCircle className="h-5 w-5 text-green-500" />;
  };

  const getStatusText = (issues: number, duplicates: number) => {
    if (issues > 0 && duplicates > 0) return `${issues} issues, ${duplicates} duplicates`;
    if (issues > 0) return `${issues} dateline issues`;
    if (duplicates > 0) return `${duplicates} duplicates`;
    return 'No issues found';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-600">
          AI-powered newspaper proofing and analysis system
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="stat-value">{stats.totalAnalyzed}</p>
              <p className="stat-label">PDFs Analyzed</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Copy className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="stat-value">{stats.totalDuplicates}</p>
              <p className="stat-label">Duplicates Found</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Megaphone className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="stat-value">{stats.totalAds}</p>
              <p className="stat-label">Ads Categorized</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="stat-value">{stats.totalIssues}</p>
              <p className="stat-label">Dateline Issues</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/upload"
              className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-primary-300 hover:bg-primary-50/50 transition-all group"
            >
              <div className="p-3 bg-primary-100 rounded-lg group-hover:bg-primary-200 transition-colors">
                <FileText className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Upload PDF</h3>
                <p className="text-sm text-gray-500">Analyze new newspaper issue</p>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400 ml-auto group-hover:text-primary-500" />
            </Link>

            <Link
              to="/duplicates"
              className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-yellow-300 hover:bg-yellow-50/50 transition-all group"
            >
              <div className="p-3 bg-yellow-100 rounded-lg group-hover:bg-yellow-200 transition-colors">
                <Copy className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Check Duplicates</h3>
                <p className="text-sm text-gray-500">Review duplicate news takes</p>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400 ml-auto group-hover:text-yellow-500" />
            </Link>

            <Link
              to="/advertisements"
              className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-green-300 hover:bg-green-50/50 transition-all group"
            >
              <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                <Megaphone className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Advertisements</h3>
                <p className="text-sm text-gray-500">View categorized ads</p>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400 ml-auto group-hover:text-green-500" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Reports */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Recent Analysis Reports</h2>
          <Link to="/reports" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
            View all
          </Link>
        </div>
        <div className="divide-y divide-gray-200">
          {loading ? (
            <div className="p-8 text-center text-gray-500">
              Loading reports...
            </div>
          ) : recentReports.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No reports yet. Upload a PDF to get started.</p>
              <Link to="/upload" className="btn-primary mt-4 inline-block">
                Upload PDF
              </Link>
            </div>
          ) : (
            recentReports.map((report) => (
              <div key={report.fileId} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(report.summary.datelineIssues, report.summary.duplicateNewsTakes)}
                    <div>
                      <h3 className="font-medium text-gray-900">{report.filename}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">
                        Issue Date: {new Date(report.issueDate).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span>{report.summary.totalNewsTakes} news articles</span>
                        <span>{report.summary.totalAdvertisements} advertisements</span>
                        <span className={report.summary.datelineIssues > 0 || report.summary.duplicateNewsTakes > 0 ? 'text-yellow-600 font-medium' : 'text-green-600'}>
                          {getStatusText(report.summary.datelineIssues, report.summary.duplicateNewsTakes)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                    <Link
                      to={`/analysis/${report.fileId}`}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <ArrowRight className="h-4 w-4 text-gray-500" />
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* How It Works */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">How It Works</h2>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-lg font-bold text-primary-600">1</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Upload PDF</h3>
              <p className="text-sm text-gray-500">Upload the 12-20 page newspaper PDF</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-lg font-bold text-primary-600">2</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">AI Analysis</h3>
              <p className="text-sm text-gray-500">Gemini AI analyzes content semantically</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-lg font-bold text-primary-600">3</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Detect Issues</h3>
              <p className="text-sm text-gray-500">Finds duplicates, categorizes ads, checks dates</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-lg font-bold text-primary-600">4</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Review & Export</h3>
              <p className="text-sm text-gray-500">Review findings and export reports</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
