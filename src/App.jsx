import { useState } from "react";
import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
import Header from "./components/Header";
import DrawingPage from "./pages/DrawingPage";
import FruitListPage from "./pages/FruitListPage";
import NewDesignPage from "./pages/NewDesignPage";
import ParentDashboardPage from "./pages/ParentDashboardPage";
import LoginPage from "./pages/LoginPage";

// which header button belongs to which page
const NAV_ROUTES = {
  "new-drawing": "/",
  "fruit-list": "/fruits",
  "new-design": "/design",
};

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [mode, setMode] = useState("practice");
  const [stars] = useState(12);
  const [soundOn, setSoundOn] = useState(true);
  const [child, setChild] = useState("User-00");

  // highlight the header button that matches the current page
  const activeNav =
    Object.keys(NAV_ROUTES).find((id) => NAV_ROUTES[id] === pathname) ?? null;

  const isLogin = pathname === "/login";

  return (
    <div className="min-h-screen bg-frame p-[5px]">
      <div className="flex min-h-[calc(100vh-10px)] flex-col gap-5 bg-page p-5">
        {!isLogin && (
          <Header
            mode={mode}
            onModeChange={setMode}
            activeNav={activeNav}
            onNavigate={(id) => navigate(NAV_ROUTES[id])}
            stars={stars}
            soundOn={soundOn}
            onToggleSound={() => setSoundOn((s) => !s)}
            childName={child}
            childList={["User-00", "User-01"]}
            onSwitchChild={setChild}
            onParentDashboard={() => navigate("/parent")}
            onLogout={() => navigate("/login")}
          />
        )}

        <Routes>
          <Route path="/" element={<DrawingPage mode={mode} />} />
          <Route path="/fruits" element={<FruitListPage />} />
          <Route path="/design" element={<NewDesignPage />} />
          <Route path="/parent" element={<ParentDashboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}
