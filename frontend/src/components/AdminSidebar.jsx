import { useEffect, useState } from "react";
import {
    FiClipboard,
    FiClock,
    FiFileText,
    FiGrid,
    FiLogOut,
    FiMapPin,
    FiMenu,
    FiSettings,
    FiShield,
    FiUserCheck,
    FiUsers,
    FiX,
} from "react-icons/fi";

import { Link, useLocation, useNavigate } from "react-router-dom";
import logoBeta from "../assets/beta.png";
import { useAuth } from "../context/AuthContext";
import { getUserDisplayName, getUserPhotoUrl } from "../utils/userUtils";
import "./AdminSidebar.css";

const menus = [
  {
    name: "Dashboard",
    path: "/admin",
    icon: <FiGrid />,
  },
  {
    name: "Kelola Pengguna",
    path: "/admin/users",
    icon: <FiUsers />,
  },
  {
    name: "Kelola Area",
    path: "/admin/area",
    icon: <FiMapPin />,
  },
  {
    name: "Kelola Shift",
    path: "/admin/shift",
    icon: <FiClock />,
  },
  {
    name: "Kelola OB",
    path: "/admin/ob",
    icon: <FiUserCheck />,
  },
  {
    name: "Kelola Satpam",
    path: "/admin/satpam",
    icon: <FiShield />,
  },
  {
    name: "Kelola Tugas",
    path: "/admin/tugas",
    icon: <FiClipboard />,
  },
  {
    name: "Laporan",
    path: "/admin/laporan",
    icon: <FiFileText />,
  },
  {
    name: "Pengaturan",
    path: "/admin/setting",
    icon: <FiSettings />,
  },
];

export default function AdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const activeMenu = menus.find((item) => item.path === location.pathname);

  // Kunci scroll halaman dan dukung tombol Esc saat drawer terbuka (mobile).
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* TOP BAR (hanya tampil di layar kecil) */}
      <div className="admin-mobile-bar">
        <button
          type="button"
          className="admin-mobile-menu-btn"
          onClick={() => setIsOpen(true)}
          aria-label="Buka menu"
          aria-expanded={isOpen}
          aria-controls="admin-nav"
        >
          <FiMenu />
        </button>
        <span className="admin-mobile-title">{activeMenu?.name || "Admin"}</span>
        <img src={logoBeta} alt="BETA" className="admin-mobile-logo" />
      </div>

      <div
        className={`admin-nav-backdrop ${isOpen ? "is-open" : ""}`}
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      <aside id="admin-nav" className={`sidebar admin-nav ${isOpen ? "is-open" : ""}`}>
        {/* LOGO */}
        <div className="logo-section">
          <img
            src={logoBeta}
            alt="BETA"
            className="logo-full-img"
          />
          <button
            type="button"
            className="admin-nav-close"
            onClick={() => setIsOpen(false)}
            aria-label="Tutup menu"
          >
            <FiX />
          </button>
        </div>

        {/* PROFIL (hanya di drawer mobile) */}
        <Link to="/profile" className="admin-nav-profile">
          <img src={getUserPhotoUrl(user)} alt="" />
          <div>
            <strong>{getUserDisplayName(user, "Admin")}</strong>
            <span>{user?.role || "admin"}</span>
          </div>
        </Link>

        {/* MENU */}
        <nav className="menu">
          <p className="menu-label">ADMIN</p>

          {menus.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`menu-item ${
                location.pathname === item.path ? "active" : ""
              }`}
              aria-current={location.pathname === item.path ? "page" : undefined}
              onClick={() => setIsOpen(false)}
            >
              {item.icon}
              {item.name}
            </Link>
          ))}

        </nav>

        <button type="button" className="admin-nav-logout" onClick={handleLogout}>
          <FiLogOut /> Keluar
        </button>
      </aside>
    </>
  );
}
