import React from "react";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../types/database.types";
import { ShieldAlert, LogOut } from "lucide-react";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const { role, signOut } = useAuth();

  if (!role || !allowedRoles.includes(role)) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold mb-2">Acceso No Autorizado</h2>
        <p className="text-xs text-slate-400 max-w-sm mb-6">
          Tu rol actual (<strong className="text-emerald-400 capitalize">{role || "Sin rol"}</strong>) no
          tiene permisos para ver este panel.
        </p>
        <button
          onClick={() => signOut()}
          className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-2 cursor-pointer transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Cambiar de cuenta</span>
        </button>
      </div>
    );
  }

  return <>{children}</>;
};
