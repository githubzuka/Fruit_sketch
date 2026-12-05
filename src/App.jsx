import { useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import AuthPage from "./pages/AuthPage";
import DrawingPage from "./pages/DrawingPage";
import FruitListPage from "./pages/FruitListPage";
import NewDesignPage from "./pages/NewDesignPage";
import ParentDashboardPage from "./pages/ParentDashboardPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";

const NAV_ROUTES = {
  "new-drawing": "/",
  "fruit-list": "/fruits",
  "new-design": "/design",
};

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mode, setMode] = useState(null);
  const [workflowKey, setWorkflowKey] = useState(0);
  const [child, setChild] = useState("User-00");
  const activeNav = Object.keys(NAV_ROUTES).find((id) => NAV_ROUTES[id] === pathname) ?? null;
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setWorkflowKey((key) => key + 1);
    navigate("/", { state: null });
  };

  return (
    <div className="app-shell">
      {!isAuthPage && (
        <Header
          mode={mode}
          onModeChange={handleModeChange}
          activeNav={activeNav}
          onNavigate={(id) => navigate(NAV_ROUTES[id])}
          childName={child}
          childList={["User-00", "User-01"]}
          onSwitchChild={setChild}
          onParentDashboard={() => navigate("/parent")}
          onLogout={() => navigate("/login")}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={<DrawingPage key={workflowKey} mode={mode} onSelectMode={handleModeChange} />}
        />
        <Route path="/fruits" element={<FruitListPage />} />
        <Route path="/design" element={<NewDesignPage />} />
        <Route path="/parent" element={<ParentDashboardPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!isAuthPage && <Footer />}
    </div>
  );
}
