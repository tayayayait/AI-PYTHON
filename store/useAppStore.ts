import { create } from 'zustand';
import { Role } from '../types';

interface AppState {
  role: Role;
  selectedCaseId: string;
  maskSensitive: boolean;
  setRole: (role: Role) => void;
  setSelectedCaseId: (caseId: string) => void;
  setMaskSensitive: (value: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  role: Role.ADMIN,
  selectedCaseId: 'C-2024-001',
  maskSensitive: true,
  setRole: (role) =>
    set((state) => ({
      role,
      maskSensitive: role === Role.CUSTOMER ? true : state.maskSensitive,
    })),
  setSelectedCaseId: (caseId) => set({ selectedCaseId: caseId }),
  setMaskSensitive: (value) =>
    set((state) => ({
      maskSensitive: state.role === Role.CUSTOMER ? true : value,
    })),
}));
