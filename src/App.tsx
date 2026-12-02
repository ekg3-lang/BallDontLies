import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/stores/theme';
import { SoundProvider } from '@/stores/sound';
import HomePage from '@/pages/HomePage';
import CreateArenaPage from '@/pages/CreateArenaPage';
import ArenaPublicPage from '@/pages/ArenaPublicPage';
import ArenaAdminPage from '@/pages/ArenaAdminPage';
import PlayerProfilePage from '@/pages/PlayerProfilePage';
import NotFoundPage from '@/pages/NotFoundPage';

export default function App() {
  return (
    <ThemeProvider>
      <SoundProvider>
        <BrowserRouter>
          <div className="relative min-h-screen flex flex-col">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/create" element={<CreateArenaPage />} />
              <Route path="/arena/:arenaId" element={<ArenaPublicPage />} />
              <Route path="/arena/:arenaId/admin/:adminToken" element={<ArenaAdminPage />} />
              <Route path="/arena/:arenaId/player/:participantId" element={<PlayerProfilePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
            }}
          />
        </BrowserRouter>
      </SoundProvider>
    </ThemeProvider>
  );
}
