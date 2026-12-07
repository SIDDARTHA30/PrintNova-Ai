import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PrintHubPage } from './pages/PrintHubPage';
import { AiStudioPage } from './pages/AiStudioPage';
import { HistoryPage } from './pages/HistoryPage';
import { OffersPage } from './pages/OffersPage';
import { SecurityPage } from './pages/SecurityPage';
import { KioskLandingPage } from './pages/KioskLandingPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { KioskSimulatorPage } from './pages/KioskSimulatorPage';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 transition-colors duration-300">
            <div>
              <Navbar />
              <main className="min-h-[calc(100vh-4rem-12rem)]">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/print" element={<PrintHubPage />} />
                  <Route path="/ai" element={<AiStudioPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/offers" element={<OffersPage />} />
                  <Route path="/profile" element={<SecurityPage />} />
                  <Route path="/security" element={<SecurityPage />} />
                  <Route path="/kiosk/:kioskId" element={<KioskLandingPage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/admin/kiosk-simulator" element={<KioskSimulatorPage />} />
                </Routes>
              </main>
            </div>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
