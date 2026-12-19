import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Curriculum, TrackPage } from './pages/Curriculum';
import { Dashboard } from './pages/Dashboard';
import { LessonPage } from './pages/LessonPage';
import { Mistakes } from './pages/Mistakes';
import { Datasets, Notes, Settings } from './pages/Misc';
import { Review } from './pages/Review';
import { Sandbox } from './pages/Sandbox';
import { PythonSandbox } from './pages/PythonSandbox';
import { WidgetGallery } from './pages/WidgetGallery';

// HashRouter so deep links work on static hosting (GitHub Pages) without server config.
export default function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/curriculum" element={<Curriculum />} />
          <Route path="/track/:trackId" element={<TrackPage />} />
          <Route path="/lesson/:lessonId" element={<LessonPage />} />
          <Route path="/review" element={<Review />} />
          <Route path="/mistakes" element={<Mistakes />} />
          <Route path="/sandbox" element={<Sandbox />} />
          <Route path="/python" element={<PythonSandbox />} />
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/widgets" element={<WidgetGallery />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}
