import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [mode, setMode] = useState("login");
  const [msg, setMsg] = useState("");

  async function go() {
    setMsg("");
    const { error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password: pwd })
        : await supabase.auth.signUp({ email, password: pwd });
    if (error) setMsg(error.message);
    else nav("/");
  }

  return (
    <div className="p-6 max-w-sm mx-auto space-y-3 pt-20">
      <h1 className="text-2xl font-bold">Connexion</h1>
      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full border rounded-lg p-3"
      />
      <input
        type="password"
        placeholder="Mot de passe"
        value={pwd}
        onChange={(e) => setPwd(e.target.value)}
        className="w-full border rounded-lg p-3"
      />
      <button
        onClick={go}
        className="w-full bg-chantier-accent text-white font-bold py-3 rounded-lg"
      >
        {mode === "login" ? "Se connecter" : "Créer un compte"}
      </button>
      <button
        onClick={() => setMode(mode === "login" ? "signup" : "login")}
        className="text-sm text-gray-500 underline"
      >
        {mode === "login"
          ? "Pas de compte ? Créer un compte"
          : "J'ai déjà un compte"}
      </button>
      {msg && <p className="text-red-600 text-sm">{msg}</p>}
    </div>
  );
}
