import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ModuleRoadmapPage } from './pages/ModuleRoadmapPage';
import { LessonWorkspacePage } from './pages/LessonWorkspacePage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/:moduleId"
              element={
                <ProtectedRoute>
                  <ModuleRoadmapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/:moduleId/lessons/:lessonId"
              element={
                <ProtectedRoute>
                  <LessonWorkspacePage mode="lesson" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/:moduleId/final"
              element={
                <ProtectedRoute>
                  <LessonWorkspacePage mode="final" />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
