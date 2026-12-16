import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Chantiers from "./pages/Chantiers";
import NouveauChantier from "./pages/NouveauChantier";
import Login from "./pages/Login";
import ChantierDetail from "./pages/ChantierDetail";

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 pb-20">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/chantiers" element={<Chantiers />} />
          <Route path="/nouveau" element={<NouveauChantier />} />
          <Route path="/login" element={<Login />} />
          <Route path="/chantiers/:id" element={<ChantierDetail />} />
        </Routes>
      </div>
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 flex justify-around py-2">
        <NavLink to="/" className="p-4 text-2xl">
          🏠
        </NavLink>
        <NavLink to="/chantiers" className="p-4 text-2xl">
          📋
        </NavLink>
        <NavLink
          to="/nouveau"
          className="p-4 text-2xl bg-orange-500 text-white rounded-full -mt-4 shadow-lg"
        >
          ➕
        </NavLink>
      </nav>
    </BrowserRouter>
  );
}
