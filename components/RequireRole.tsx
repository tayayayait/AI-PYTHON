import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Role } from '../types';
import { useAppStore } from '../store/useAppStore';
import { ROLE_HOME } from '../routes';

interface RequireRoleProps {
  roles: Role[];
  children: React.ReactNode;
}

export const RequireRole: React.FC<RequireRoleProps> = ({ roles, children }) => {
  const role = useAppStore((state) => state.role);
  const location = useLocation();

  if (!roles.includes(role)) {
    return <Navigate to={ROLE_HOME[role]} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
