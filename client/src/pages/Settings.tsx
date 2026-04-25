import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Key,
  Info,
  ExternalLink
} from 'lucide-react';

export function Settings() {
  const [geminiKey, setGeminiKey] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    // In a real app, this would save to backend or secure storage
    localStorage.setItem('gemini_api_key', geminiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">
          Configure your Daily Excelsior Proofing System
        </p>
      </div>

      {/* Gemini AI Configuration */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <Key className="h-5 w-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">Gemini AI Configuration</h2>
          </div>
        </div>
        <div className="card-body space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-900">About Gemini AI Integration</h3>
                <p className="text-sm text-blue-700 mt-1">
                  This application uses Google Gemini AI for semantic duplicate detection
                  and advertisement categorization. You need a valid API key to enable AI features.
                </p>
                <a
                  href="https://makersuite.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 mt-2"
                >
                  Get API Key
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Gemini API Key
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Enter your Gemini API key"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Your API key is stored locally in your browser
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleSave}
              className="btn-primary"
            >
              Save Settings
            </button>
            {saved && (
              <span className="text-sm text-green-600">Saved successfully!</span>
            )}
          </div>
        </div>
      </div>

      {/* About */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <SettingsIcon className="h-5 w-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">About</h2>
          </div>
        </div>
        <div className="card-body">
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              <strong>Daily Excelsior Proofing System</strong>
            </p>
            <p>Version: 1.0.0</p>
            <p>Copyright Rishav Thappa</p>
            <p className="pt-2">
              AI-powered newspaper proofing system for detecting duplicate news,
              categorizing advertisements, and validating datelines.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
