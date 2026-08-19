import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import CalibrationPage from './pages/CalibrationPage';
import ExecutionPage from './pages/ExecutionPage';
import ReportsPage from './pages/ReportsPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen bg-[#f9f9ff]">
          <Navbar />
          <main className="flex-grow pt-16">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/calibration" element={<CalibrationPage />} />
              <Route path="/calibration/all" element={<CalibrationPage />} />
              <Route path="/calibration/run" element={<ExecutionPage />} />
              <Route path="/calibration/:instrumentSlug/:modelSlug/run" element={<ExecutionPage />} />
              <Route path="/calibration/:instrumentSlug" element={<CalibrationPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/reports/:categorySlug" element={<ReportsPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}
