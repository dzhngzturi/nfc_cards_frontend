import React from "react";
import { Routes, Route } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import CardsPage from "./pages/CardsPage";
import PublicCardPage from "./pages/PublicCardPage";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Public route for scanning NFC/QR */}
      <Route path="/card/:uid" element={<PublicCardPage />} />

      {/* Protected routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="profile" element={<ProfilePage />} />
        <Route path="cards" element={<CardsPage />} />
      </Route>

      {/* default redirect */}
      <Route path="*" element={<LoginPage />} />
    </Routes>
  );
};

export default App;
