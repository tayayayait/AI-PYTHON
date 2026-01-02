import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FolderOpen,
  FileText,
  Settings,
  Bell,
  Search,
  Menu,
  User,
  BarChart,
  Sparkles,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Role } from '../types';
import { useAppStore } from '../store/useAppStore';
import { ROLE_ALLOWED_PREFIXES, ROLE_HOME } from '../routes';

export const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const currentRole = useAppStore((state) => state.role);
  const setRole = useAppStore((state) => state.setRole);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (currentRole === Role.CUSTOMER) {
      navigate(ROLE_HOME[Role.CUSTOMER], { replace: true });
      return;
    }

    const allowedPrefixes = ROLE_ALLOWED_PREFIXES[currentRole] ?? [];
    if (!allowedPrefixes.some((prefix) => location.pathname.startsWith(prefix))) {
      navigate(ROLE_HOME[currentRole], { replace: true });
    }
  }, [currentRole, location.pathname, navigate]);

  const NavItem = ({
    to,
    label,
    icon: Icon,
    roles,
  }: {
    to: string;
    label: string;
    icon: any;
    roles?: Role[];
  }) => {
    if (roles && !roles.includes(currentRole)) return null;

    return (
      <NavLink
        to={to}
        className={({ isActive }) =>
          `w-full flex items-center px-4 py-3 text-sm font-medium transition-colors ${
            isActive ? 'bg-brand-primary text-white' : 'text-neutral-text hover:bg-neutral-bg'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-white' : 'text-neutral-textMuted'}`} />
            {sidebarOpen && <span>{label}</span>}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen bg-neutral-bg flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-neutral-border p-4 flex justify-between items-center sticky top-0 z-20">
        <span className="font-bold text-brand-primary text-lg">AI 이민 CRM</span>
        <button onClick={() => setSidebarOpen(!sidebarOpen)}>
          <Menu className="h-6 w-6 text-neutral-text" />
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-60' : 'w-0 md:w-16'
        } transition-all duration-300 bg-white border-r border-neutral-border flex-shrink-0 flex flex-col fixed md:relative h-full z-10 overflow-hidden`}
      >
        <div className="h-16 flex items-center px-6 border-b border-neutral-border">
          <div className="h-8 w-8 bg-brand-primary rounded-lg flex items-center justify-center mr-3">
            <span className="text-white font-bold text-xl">A</span>
          </div>
          {sidebarOpen && (
            <span className="font-bold text-neutral-textStrong text-lg truncate">AI 이민 CRM</span>
          )}
        </div>

        <nav className="flex-1 py-4 space-y-1">
          <NavItem to="/dashboard" label="대시보드" icon={LayoutDashboard} />
          <NavItem to="/cases" label="케이스 관리" icon={FolderOpen} />
          <NavItem to="/ocr" label="문서 / OCR" icon={FileText} />
          <NavItem to="/ai" label="AI 결과/정책" icon={Sparkles} roles={[Role.ADMIN]} />
          <NavItem to="/analytics" label="지표 분석" icon={BarChart} roles={[Role.ADMIN]} />
          <NavItem to="/settings" label="설정" icon={Settings} roles={[Role.ADMIN]} />
        </nav>

        <div className="p-4 border-t border-neutral-border">
          {sidebarOpen && (
            <div className="text-xs font-semibold text-neutral-textMuted uppercase mb-2">
              사용자 역할
            </div>
          )}
          <select
            className="w-full h-10 px-2 text-sm border border-neutral-border rounded bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
            value={currentRole}
            onChange={(e) => {
              const nextRole = e.target.value as Role;
              setRole(nextRole);
              navigate(ROLE_HOME[nextRole]);
            }}
          >
            <option value={Role.ADMIN}>관리자 (Admin)</option>
            <option value={Role.OPERATOR}>실무자 (Operator)</option>
            <option value={Role.CUSTOMER}>고객 (Customer)</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-neutral-border flex justify-between items-center px-6 flex-shrink-0">
          <div className="flex items-center w-full max-w-md">
            <div className="relative w-full">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-neutral-textMuted" />
              </span>
              <input
                type="text"
                placeholder="케이스, 고객명 검색..."
                className="block w-full pl-10 pr-3 py-2 border border-neutral-border rounded-md leading-5 bg-neutral-bg placeholder-neutral-textMuted focus:outline-none focus:bg-white focus:ring-1 focus:ring-brand-primary sm:text-sm"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button className="text-neutral-textMuted hover:text-neutral-textStrong relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-status-danger ring-2 ring-white"></span>
            </button>
            <div className="h-8 w-8 bg-brand-accent/10 rounded-full flex items-center justify-center text-brand-accent">
              <User className="h-5 w-5" />
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6 scroll-smooth">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
