import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import {
  Megaphone,
  ArrowLeft,
  FileText,
  Building2,
  GraduationCap,
  Stethoscope,
  Briefcase,
  Home,
  Car,
  Heart,
  AlertCircle,
  Loader2
} from 'lucide-react';

const categoryIcons: Record<string, any> = {
  'Real Estate': Home,
  'Jobs & Employment': Briefcase,
  'Education': GraduationCap,
  'Health & Medical': Stethoscope,
  'Automobile': Car,
  'Business Services': Building2,
  'Personal Announcements': Heart,
  'Government & Tenders': AlertCircle
};

export function Advertisements() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/analysis/advertisements`);
      if (response.data.success) {
        setReports(response.data.reports);
      }
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const allAds = reports.flatMap(report => 
    (report.summary?.adCategories || {}).entries ? 
      Object.entries(report.summary.adCategories).map(([category, count]) => ({
        category,
        count,
        reportId: report.fileId,
        filename: report.filename
      })) : []
  );

  const categoryTotals = allAds.reduce((acc, ad) => {
    acc[ad.category] = (acc[ad.category] || 0) + ad.count;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Advertisement Categories</h1>
          <p className="text-gray-600 mt-1">
            AI-categorized advertisements across all analyzed issues
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(categoryTotals).map(([category, count]) => {
            const Icon = categoryIcons[category] || Megaphone;
            return (
              <div
                key={category}
                className="stat-card hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedCategory(category)}
              >
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-green-100 rounded-lg">
                    <Icon className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="stat-value">{count}</p>
                    <p className="stat-label">{category}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
