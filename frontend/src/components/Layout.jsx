import ProfilePicture from "./ProfilePicture";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Wallet,
  Receipt,
  LogOut,
  Menu,
} from "lucide-react";
import { useState } from "react";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const navigation = [
    {
      name: "Dashboard",
      path: "/",
      icon: LayoutDashboard,
    },
    {
      name: "Categories",
      path: "/categories",
      icon: Wallet,
    },
    {
      name: "Expenses",
      path: "/expenses",
      icon: Receipt,
    },
  ];

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Wallet size={24} />
          </div>

          <div>
            <h2>Expense and Budget Tracker</h2>
            <p>Personal Finance Management</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-heading">MENU</p>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <ProfilePicture />

            <div className="user-info">
              <p>Logged in user</p>
              <span>{user?.email || "User"}</span>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu size={22} />
          </button>

          <div className="topbar-title">
            <h1>Expense and Budget Tracker</h1>
            <p>Manage your finances and monitor your spending.</p>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>

        {/* Student project footer */}
        <footer className="student-footer">
          <div className="footer-student-details">
            <strong>Manishimwe Theogene</strong>
            <span>Registration Number: 223007186</span>
            <span>
              University of Rwanda – College of Business and Economics
            </span>
            <span>Business Information Technology (BIT)</span>
          </div>

          <div className="footer-project-details">
            <strong>Expense and Budget Tracker</strong>
            <span>© 2026 · Academic Project</span>
          </div>
        </footer>
      </main>
    </div>
  );
}