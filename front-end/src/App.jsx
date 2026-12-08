import { Routes, Route, Navigate } from "react-router-dom";
import AuthPage from "./pages/AuthPage";
import ChatApp from "./pages/ChatPage";
import { useVisualViewport } from "./hooks/useVisualViewport.js";

export default function App() {
  useVisualViewport();
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/home" element={<ChatApp />} />

      {/* default */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}
