import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import logo from "../assets/Logo.png";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const { login, loading, error } = useAuth();
  const [username, setUsername] = useState(() =>
    localStorage.getItem("rememberMe") === "true" ? localStorage.getItem("rememberUsername") || "" : ""
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  // Isi awal dari "Ingat saya" dibaca langsung saat state dibuat (tanpa useEffect).
  const [remember, setRemember] = useState(() =>
    localStorage.getItem("rememberMe") === "true" && Boolean(localStorage.getItem("rememberUsername"))
  );

  const handleLogin = async (e) => {
    e.preventDefault();
    setLocalError("");

    // Validasi input
    if (!username || !password) {
      setLocalError("Username dan password harus diisi");
      return;
    }

    try {
      const result = await login(username, password);
      
      // Handle remember me functionality
      if (remember) {
        localStorage.setItem("rememberUsername", username);
        localStorage.setItem("rememberMe", "true");
      } else {
        localStorage.removeItem("rememberUsername");
        localStorage.removeItem("rememberMe");
      }
      
      // Arahan berdasarkan role 
      if (result.user && result.user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setLocalError(err.response?.data?.message || "Login gagal. Silahkan coba lagi.");
    }
  };

  const displayError = localError || error;

  return (
    <div className="login-container">
      <div className="login-card">
        <img src={logo} alt="logo" className="logo" />

        <h2 className="bps">BADAN PUSAT STATISTIK</h2>
        <h2 className="bps">KOTA SUKABUMI</h2>

        <h1 className="title">BETA</h1>
        <p className="subtitle">Bersih,Tertata dan Aman</p>

        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Username/Email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
          />
          <div className="password-input-wrap">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              disabled={loading}
            >
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>

          <div className="remember-container">
            <input
              type="checkbox"
              id="remember"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              disabled={loading}
            />
            <label htmlFor="remember">Ingat saya</label>
          </div>

          {displayError && (
            <div className="error-message" style={{ color: "red", marginBottom: "10px" }}>
              ❌ {displayError}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Loading..." : "Login"}
          </button>
        </form>

        <p className="forgot">
          Lupa Password? <a href="whatsapp://send?phone=08" target="_blank" rel="noreferrer">Hubungi Admin</a>
        </p>
      </div>
    </div>
  );
}
