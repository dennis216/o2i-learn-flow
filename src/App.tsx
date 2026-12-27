import { Suspense, lazy, type ReactNode } from 'react';
import { AppearanceProvider } from '@/contexts/AppearanceContext';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/contexts/AuthContext';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { useMemoryCleanup } from '@/hooks/useMemoryCleanup';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import DeskPet from '@/components/DeskPet';
import Index from '@/pages/Index';
import Profile from '@/pages/Profile';
import PageErrorBoundary from '@/components/PageErrorBoundary';
import Review from '@/pages/Review';
import Practice from '@/pages/Practice';
import Quiz from '@/pages/Quiz';
import { AI_CHAT_ENABLED } from '@/lib/aiTutor';

const Auth = lazy(() => import('@/pages/Auth'));
const Courses = lazy(() => import('@/pages/Courses'));
const SolutionRequests = lazy(() => import('@/pages/SolutionRequests'));
const SolutionRequestThread = lazy(() => import('@/pages/SolutionRequestThread'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const Admin = lazy(() => import('@/pages/Admin'));
const LegacyVideoRedirect = lazy(() => import('@/components/courses/LegacyVideoRedirect'));
const AITutor = lazy(() => import('@/pages/AITutor'));
const Team = lazy(() => import('@/pages/Team'));
const Playground = lazy(() => import('@/pages/Playground'));
const IslandStart = lazy(() => import('@/pages/IslandSite'));
// Round-6 art sample, dev server only (removed from production builds).
const IslandSample = import.meta.env.DEV ? lazy(() => import('@/components/IslandSample')) : null;
// Plan-D 6400x4800 graybox world: development only, never in the production build.
const WorldD = import.meta.env.DEV ? lazy(() => import('@/components/worldD/WorldD')) : null;
const InfinityIsland = lazy(() => import('@/pages/InfinityIsland'));
const Arena = lazy(() => import('@/pages/Arena'));
const NotFound = lazy(() => import('@/pages/NotFound'));

const queryClient = new QueryClient();

function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <div key={pathname} className="page-enter"><PageErrorBoundary>{children}</PageErrorBoundary></div>;
}

function PageLoader() {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="space-y-4 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
        <p className="text-sm text-muted-foreground">{t('Loading page...', '加载中…')}</p>
      </div>
    </div>
  );
}

function AppNavigation() {
  useMemoryCleanup();
  return <Navbar />;
}

export default function App() {
  return (
    <AppearanceProvider>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AppNavigation />
              <Suspense fallback={<PageLoader />}>
                <PageTransition>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/courses" element={<Courses />} />
                  <Route path="/practice" element={<Practice />} />
                  <Route path="/practice/:videoId" element={<LegacyVideoRedirect />} />
                  <Route path="/ai-tutor" element={AI_CHAT_ENABLED ? <AITutor /> : <Navigate to="/courses" replace />} />
                  <Route path="/playground" element={<Playground />} />
                  <Route path="/solution-requests" element={<SolutionRequests />} />
                  <Route path="/solution-requests/:id" element={<SolutionRequestThread />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/team" element={<Team />} />
                  {/* About Us was folded into the homepage (awards, team, contact). */}
                  <Route path="/about" element={<Navigate to="/" replace />} />
                  <Route path="/learn" element={<Navigate to="/courses" replace />} />
                  <Route path="/learn/:lessonId" element={<Navigate to="/courses" replace />} />
                  <Route path="/review" element={<Review />} />
                  <Route path="/quiz" element={<Quiz />} />
                  <Route path="/arcade" element={<IslandStart />} />
                  <Route path="/island" element={<InfinityIsland />} />
                  {IslandSample && <Route path="/arcade/sample" element={<IslandSample />} />}
                  {WorldD && <Route path="/arcade/world" element={<WorldD />} />}
                  <Route path="/arena" element={<Arena />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </PageTransition>
              </Suspense>
              <Footer />
              <DeskPet />
            </BrowserRouter>
          </TooltipProvider>
      </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
    </AppearanceProvider>
  );
}
