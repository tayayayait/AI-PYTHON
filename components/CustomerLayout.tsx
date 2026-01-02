import React, { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { MessageCircle, ListChecks, User } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Role } from '../types';
import { ROLE_HOME } from '../routes';

export const CustomerLayout: React.FC = () => {
  const currentRole = useAppStore((state) => state.role);
  const setRole = useAppStore((state) => state.setRole);
  const navigate = useNavigate();

  useEffect(() => {
    if (currentRole !== Role.CUSTOMER) {
      navigate(ROLE_HOME[currentRole], { replace: true });
    }
  }, [currentRole, navigate]);

  return (
    <div className="min-h-screen bg-neutral-bg flex flex-col">
      <header className="h-14 bg-white border-b border-neutral-border flex items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-brand-primary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold">A</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-neutral-textStrong">AI 이민 CRM</div>
            <div className="text-[10px] text-neutral-textMuted">고객 포털</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            className="h-9 px-2 text-xs border border-neutral-border rounded bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
            value={currentRole}
            onChange={(e) => {
              const nextRole = e.target.value as Role;
              setRole(nextRole);
              navigate(ROLE_HOME[nextRole]);
            }}
          >
            <option value={Role.CUSTOMER}>고객 (Customer)</option>
            <option value={Role.OPERATOR}>실무자 (Operator)</option>
            <option value={Role.ADMIN}>관리자 (Admin)</option>
          </select>
          <div className="h-8 w-8 bg-brand-accent/10 rounded-full flex items-center justify-center text-brand-accent">
            <User className="h-4 w-4" />
          </div>
        </div>
      </header>

      <nav className="bg-white border-b border-neutral-border flex items-center justify-center gap-4 text-sm">
        <NavLink
          to="/customer/chat"
          className={({ isActive }) =>
            `flex items-center gap-2 px-4 py-3 font-medium ${
              isActive ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-neutral-textMuted'
            }`
          }
        >
          <MessageCircle className="h-4 w-4" />
          AI 상담
        </NavLink>
        <NavLink
          to="/customer/status"
          className={({ isActive }) =>
            `flex items-center gap-2 px-4 py-3 font-medium ${
              isActive ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-neutral-textMuted'
            }`
          }
        >
          <ListChecks className="h-4 w-4" />
          진행 현황
        </NavLink>
      </nav>

      <main className="flex-1 p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
};
