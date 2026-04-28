import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import IntegrationPort from './pages/IntegrationPort';
import PlantPage from './pages/PlantPage';
import MasterDataPage from './pages/MasterDataPage';
import BOMManager from './pages/BOMManager';
import BudgetPage from './pages/BudgetPage';
import Sidebar from './components/Layout/Sidebar';
import MethodologyCovenant from './pages/MethodologyCovenant';
import CostCards from './pages/CostCards';
import ScenarioSimulator from './pages/ScenarioSimulator';
import ProductionWheelPage from './pages/ProductionWheelPage';
import AuditPackPage from './pages/AuditPackPage';
import SettingsPage from './pages/SettingsPage';

function PrivateRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="bg-navy min-h-screen flex items-center justify-center text-white">
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function PageLayout({ children }) {
  return (
    <div className="min-h-screen bg-navy flex">
      <Sidebar />
      <div className="flex-1 ml-64">{children}</div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      {/* ===== PUBLIC ===== */}
      <Route path="/login" element={<LoginPage />} />

      {/* ===== DASHBOARD – ALL AUTHENTICATED USERS ===== */}
      <Route path="/" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />

      {/* ===== MASTER DATA HUB ===== */}
      <Route
        path="/master-data"
        element={
          <PrivateRoute allowedRoles={['EXECUTIVE', 'FINANCE', 'PLANT']}>
            <PageLayout><MasterDataPage /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== METHODOLOGY COVENANT – ALL AUTHENTICATED ===== */}
      <Route
        path="/methodology"
        element={
          <PrivateRoute>
            <PageLayout><MethodologyCovenant /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== SKU COST CARDS – EXECUTIVE, FINANCE, PLANT ===== */}
      <Route
        path="/sku-cost"
        element={
          <PrivateRoute allowedRoles={['EXECUTIVE', 'FINANCE', 'PLANT']}>
            <PageLayout><CostCards /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== SCENARIO SIMULATOR – EXECUTIVE, FINANCE, PLANT ===== */}
      <Route
        path="/simulate"
        element={
          <PrivateRoute allowedRoles={['EXECUTIVE', 'FINANCE', 'PLANT']}>
            <PageLayout><ScenarioSimulator /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== BOM RECIPE MANAGER – EXECUTIVE, PLANT (Finance can view only) ===== */}
      <Route
        path="/bom"
        element={
          <PrivateRoute allowedRoles={['EXECUTIVE', 'PLANT']}>
            <PageLayout><BOMManager /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== INTEGRATION PORT (PILLAR 7) – FINANCE ONLY ===== */}
      <Route
        path="/reconciliation"
        element={
          <PrivateRoute allowedRoles={['FINANCE', 'EXECUTIVE']}>
            <IntegrationPort />
          </PrivateRoute>
        }
      />

      {/* ===== PLANT OPERATIONS – EXECUTIVE, PLANT ===== */}
      <Route
        path="/plant"
        element={
          <PrivateRoute allowedRoles={['PLANT', 'EXECUTIVE']}>
            <PlantPage />
          </PrivateRoute>
        }
      />

      {/* ===== PRODUCTION WHEEL (PILLAR 8) – EXECUTIVE, PLANT, FINANCE (view only) ===== */}
      <Route
        path="/production-wheel"
        element={
          <PrivateRoute allowedRoles={['PLANT', 'EXECUTIVE', 'FINANCE']}>
            <PageLayout><ProductionWheelPage /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== BUDGET COMMAND CENTER – EXECUTIVE, FINANCE ===== */}
      <Route
        path="/budget"
        element={
          <PrivateRoute allowedRoles={['EXECUTIVE', 'FINANCE']}>
            <PageLayout><BudgetPage /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== AUDIT PACK GENERATOR – EXECUTIVE, FINANCE, AUDITOR ===== */}
      <Route
        path="/audit-pack"
        element={
          <PrivateRoute allowedRoles={['EXECUTIVE', 'FINANCE', 'AUDITOR']}>
            <PageLayout><AuditPackPage /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== SETTINGS – ALL AUTHENTICATED (content varies by role) ===== */}
      <Route
        path="/settings"
        element={
          <PrivateRoute>
            <PageLayout><SettingsPage /></PageLayout>
          </PrivateRoute>
        }
      />

      {/* ===== FALLBACK ===== */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;