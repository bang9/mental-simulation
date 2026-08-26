import { Route, Routes } from 'react-router-dom';
import { AppHeader } from './components/ui/AppHeader';
import Landing from './pages/Landing';
import Assessment from './pages/Assessment';
import Results from './pages/Results';
import History from './pages/History';

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/run" element={<Assessment />} />
          <Route path="/result" element={<Results />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </main>
    </div>
  );
}
