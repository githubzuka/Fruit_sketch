import { useEffect, useState } from "react";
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
import ContributePage from "./pages/ContributePage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import ProfilePage from "./pages/ProfilePage";
import ChoosePage from "./pages/ChoosePage";
import { setSignedInUser, clearSignedInUser, getSignedInUser } from "./data/contributions";
import { logOut, fetchMe } from "./data/api";
import { usePageSeo } from "./seo/meta";

const NAV_ROUTES = {
  home: "/",
  "new-drawing": "/",  
  "fruit-list": "/fruits",
  "new-design": "/design",
};

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const [mode, setMode] = useState(null);
  const [workflowKey, setWorkflowKey] = useState(0);
  const cached = getSignedInUser();
  const [child, setChild] = useState(cached?.name ?? "");
  const [isAdmin, setIsAdmin] = useState(cached?.role === "admin");
  const [userEmail, setUserEmail] = useState(cached?.email ?? null);
  const [isSignedIn, setIsSignedIn] = useState(Boolean(cached?.name));
  const activeNav = Object.keys(NAV_ROUTES).find((id) => NAV_ROUTES[id] === pathname) ?? null;
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isProtected = ["/contribute", "/parent", "/admin"].includes(pathname);

  // Keep title, description, canonical and structured data in sync per route.
  usePageSeo(pathname);

  // Re-check the server session on load (cookie may still be valid even
  // after a refresh, or may have expired while localStorage stayed stale).
  useEffect(() => {
    let alive = true;
    fetchMe()
      .then((me) => {
        if (!alive) return;
        if (me.signedIn) {
          setSignedInUser(me);
          setChild(me.name);
          setUserEmail(me.email);
          setIsAdmin(me.role === "admin");
          setIsSignedIn(true);
        } else {
          clearSignedInUser();
          setIsAdmin(false);
          setIsSignedIn(false);
          setChild("");
          setUserEmail(null);
        }
      })
      .catch(() => { });
    return () => { alive = false; };
  }, []);

  // Coming from /choose with "Draw a fruit" -> always start at the mode picker.
  useEffect(() => {
    if (pathname === "/" && location.state?.pickMode) {
      setMode(null);
      setWorkflowKey((key) => key + 1);
    }
  }, [pathname, location.state]);

  const handleAuthSuccess = (user) => {
    setSignedInUser(user);
    setChild(user.name);
    setUserEmail(user.email);
    setIsAdmin(user.role === "admin");
    setIsSignedIn(true);
    if (user.role === "admin") navigate("/admin");
    else if (user.role === "parent") navigate("/parent");
    else navigate("/choose");
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setWorkflowKey((key) => key + 1);
    navigate("/", { state: null });
  };

  const handleNavigate = (id) => {
    // "New Drawing" always restarts the workflow from the mode picker.
    if (id === "new-drawing") {
      setMode(null);
      setWorkflowKey((key) => key + 1);
      navigate("/", { state: null });
      return;
    }
    navigate(NAV_ROUTES[id]);
  };

  const handleLogout = () => {
    logOut().catch(() => { });
    clearSignedInUser();
    setIsAdmin(false);
    setIsSignedIn(false);
    setChild("");
    setUserEmail(null);
    navigate("/login");
  };

  return (
    <div className="app-shell">
      {!isAuthPage && (
        <Header
          mode={mode}
          onModeChange={handleModeChange}
          activeNav={activeNav}
          onNavigate={handleNavigate}
          childName={child}
          isSignedIn={isSignedIn}
          onSignIn={() => navigate("/login")}
          onSignUp={() => navigate("/signup")}
          onParentDashboard={() => navigate("/parent")}
          onContribute={() => navigate("/contribute")}
          onAdminDashboard={isAdmin ? () => navigate("/admin") : null}
          userEmail={userEmail}
          onLogout={handleLogout}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <DrawingPage
              key={workflowKey}
              mode={mode}
              onSelectMode={handleModeChange}
              isSignedIn={isSignedIn}
              onRequireAuth={() => navigate("/login")}
              onProfile={() => navigate("/profile")}
            />
          }
        />
        <Route path="/fruits" element={<FruitListPage />} />
        <Route path="/design" element={<NewDesignPage />} />
        <Route path="/predict" element={<Navigate to="/" replace />} />
        <Route path="/parent" element={<ParentDashboardPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route
          path="/contribute"
          element={
            <ContributePage
              key={location.state?.object ?? "contribute"}
              isSignedIn={isSignedIn}
              initialObject={location.state?.object ?? null}
            />
          }
        />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/profile" element={<ProfilePage onSignOut={handleLogout} />} />
        <Route path="/choose" element={<ChoosePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<AuthPage mode="login" onAuthSuccess={handleAuthSuccess} />} />
        <Route path="/signup" element={<AuthPage mode="signup" onAuthSuccess={handleAuthSuccess} />} />
        <Route path="*" element={<Navigate to={isSignedIn ? "/" : "/login"} replace />} />
      </Routes>

      {!isAuthPage && <Footer />}
    </div>
  );
}

