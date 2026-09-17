import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Crown, Zap, Sparkles, ArrowRight, Home, CheckCircle } from 'lucide-react';

export const DashboardSelector = () => {
  const { selectProfile } = useAuth();
  const [loadingName, setLoadingName] = useState(null);

  const profiles = [
    {
      id: 'babullu',
      name: 'Babullu',
      role: "Babullu's Dashboard",
      description: 'Shared flat expense tracking & settlements',
      icon: Crown,
      badge: 'Admin / Member 1',
      avatarBg: 'bg-gradient-to-tr from-amber-500 via-emerald-500 to-teal-500',
      cardBorder: 'border-emerald-500/30 hover:border-emerald-500',
      badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
    },
    {
      id: 'pandu',
      name: 'Pandu',
      role: "Pandu's Dashboard",
      description: 'Monthly budget manager & grocery logs',
      icon: Zap,
      badge: 'Active Member 2',
      avatarBg: 'bg-gradient-to-tr from-blue-500 via-indigo-500 to-cyan-500',
      cardBorder: 'border-blue-500/30 hover:border-blue-500',
      badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/30'
    },
    {
      id: 'nissy',
      name: 'Nissy',
      role: "Nissy's Dashboard",
      description: 'Category analytics & bill reminder tracker',
      icon: Sparkles,
      badge: 'Active Member 3',
      avatarBg: 'bg-gradient-to-tr from-purple-500 via-pink-500 to-rose-500',
      cardBorder: 'border-purple-500/30 hover:border-purple-500',
      badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/30'
    }
  ];

  const handleSelect = async (profileName) => {
    setLoadingName(profileName);
    await selectProfile(profileName);
    setLoadingName(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-800 overflow-hidden my-4 sm:my-8">
        
        {/* Banner Header */}
        <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 p-5 sm:p-10 text-center text-white border-b border-slate-800 relative">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 mx-auto flex items-center justify-center mb-3 sm:mb-4 shadow-xl shadow-emerald-500/20">
            <Home className="w-6 h-6 sm:w-8 sm:h-8 text-slate-950 font-black" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-2">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Room Expense Tracker
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
            Choose Your Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mt-1.5 font-medium">
            Select Babullu, Pandu, or Nissy to directly enter the room dashboard.
          </p>
        </div>

        {/* 3 Persona Cards Grid */}
        <div className="p-4 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-6">
          {profiles.map((p) => {
            const Icon = p.icon;
            const isLoading = loadingName === p.name;

            return (
              <div
                key={p.id}
                onClick={() => !loadingName && handleSelect(p.name)}
                className={`group relative rounded-xl sm:rounded-2xl bg-slate-800/60 p-4 sm:p-6 border ${p.cardBorder} hover:bg-slate-800/90 active:scale-[0.98] transition-all duration-200 cursor-pointer flex flex-col justify-between hover:shadow-2xl touch-manipulation`}
              >
                <div>
                  {/* Top Avatar & Badge */}
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <div className={`w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl ${p.avatarBg} flex items-center justify-center text-white shadow-md`}>
                      <Icon className="w-5 h-5 sm:w-7 sm:h-7" />
                    </div>
                    <span className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border ${p.badgeColor}`}>
                      {p.badge}
                    </span>
                  </div>

                  {/* Profile Name & Role */}
                  <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-emerald-400 transition-colors">
                    {p.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs font-bold text-emerald-400 mt-0.5">
                    {p.role}
                  </p>
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                    {p.description}
                  </p>
                </div>

                {/* Bottom Action Button */}
                <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-slate-700/50 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">
                    {isLoading ? 'Opening...' : 'Open Dashboard'}
                  </span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-slate-700 group-hover:bg-emerald-500 text-slate-300 group-hover:text-white flex items-center justify-center transition-all">
                    {isLoading ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Note */}
        <div className="p-3 sm:p-4 bg-slate-950/60 text-center text-[11px] sm:text-xs text-slate-400 border-t border-slate-800/60 flex items-center justify-center gap-1.5 px-4">
          <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
          <span>Direct access enabled — No password or registration required! Switch dashboards anytime from top header.</span>
        </div>

      </div>
    </div>
  );
};
