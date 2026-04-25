import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import {
  Calendar,
  ArrowLeft,
  CheckCircle,
  Loader2,
  AlertTriangle
} from 'lucide-react';

export function Datelines() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/analysis/datelines`);
      if (response.data.success) {
        setReports(response.data.reports);
      }
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const issuesWithDatelineProblems = reports.filter(
    r => r.summary?.datelineIssues > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dateline Validation</h1>
          <p className="text-gray-600 mt-1">
            Check page folios and article datelines for date accuracy
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : issuesWithDatelineProblems.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">All Datelines Valid!</h3>
          <p className="text-gray-500 mt-1">
            No dateline issues found across all analyzed newspaper issues.
          </p>
          <Link to="/upload" className="btn-primary mt-4 inline-block">
            Analyze New Issue
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {issuesWithDatelineProblems.map((report) => (
            <div key={report.fileId} className="card">
              <div className="card-header flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-red-600" />
                  <div>
                    <h2 className="font-semibold text-gray-900">{report.filename}</h2>
                    <p className="text-sm text-gray-500">
                      {new Date(report.issueDate).toLocaleDateString()} • {report.summary.datelineIssues} issues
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
                <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4">
                  <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-red-900">Dateline Issues Detected</h3>
                    <p className="text-sm text-red-700 mt-1">
                      {report.summary.datelineIssues} dateline issue(s) found in this issue.
                      Please review the full report for details.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
