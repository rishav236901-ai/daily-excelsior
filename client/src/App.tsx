import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Upload } from './pages/Upload';
import { Analysis } from './pages/Analysis';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { DuplicateNews } from './pages/DuplicateNews';
import { Advertisements } from './pages/Advertisements';
import { Datelines } from './pages/Datelines';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/analysis/:fileId" element={<Analysis />} />
        <Route path="/duplicates" element={<DuplicateNews />} />
        <Route path="/advertisements" element={<Advertisements />} />
        <Route path="/datelines" element={<Datelines />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  );
}

export default App;
