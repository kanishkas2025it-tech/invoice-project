import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import InvoiceList from "./pages/InvoiceList";
import InvoiceDetail from "./pages/InvoiceDetail";
import InvoiceUpload from "./pages/InvoiceUpload";
import Alerts from "./pages/Alerts";
import Vendors from "./pages/Vendors";
import VendorDetail from "./pages/VendorDetail";
import Reports from "./pages/Reports";
import AuditLogs from "./pages/AuditLogs";

import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

function MainLayout({ user, onLogout }) {
    return (
        <div className="app-container">
            <Sidebar user={user} />
            <div className="main-content">
                <Navbar user={user} onLogout={onLogout} />
                <main className="content-area">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

function App() {
    const [user, setUser] = useState(() => {
        try {
            const stored = localStorage.getItem("user");
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });

    const handleLoginSuccess = (userData) => {
        setUser(userData);
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
    };

    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/login"
                    element={
                        user ? (
                            <Navigate to="/dashboard" replace />
                        ) : (
                            <Login onLoginSuccess={handleLoginSuccess} />
                        )
                    }
                />

                <Route element={<ProtectedRoute user={user} />}>
                    <Route element={<MainLayout user={user} onLogout={handleLogout} />}>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/invoices" element={<InvoiceList />} />
                        <Route path="/invoices/:id" element={<InvoiceDetail />} />
                        <Route path="/upload" element={<InvoiceUpload />} />
                        <Route path="/alerts" element={<Alerts />} />
                        <Route path="/vendors" element={<Vendors />} />
                        <Route path="/vendors/:id" element={<VendorDetail />} />
                        <Route path="/reports" element={<Reports />} />

                        <Route
                            element={
                                <ProtectedRoute
                                    user={user}
                                    requiredRole="ADMIN"
                                />
                            }
                        >
                            <Route path="/audit-logs" element={<AuditLogs />} />
                        </Route>
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;