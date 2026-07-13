import { dbService } from '../lib/supabase';
import { ShieldCheck, LogIn, Laptop, Wifi, WifiOff, ArrowRight } from 'lucide-react';

interface NavbarProps {
  adminEmail: string | null;
  onAdminClick: () => void;
  onHomeClick: () => void;
  isAdminView: boolean;
}

export default function Navbar({ adminEmail, onAdminClick, onHomeClick, isAdminView }: NavbarProps) {
  const isRealDB = dbService.isRealSupabase();

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
        
        {/* Brand / Logo */}
        <div 
          onClick={onHomeClick}
          className="flex items-center gap-3 cursor-pointer select-none group"
        >
          <div className="w-11 h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform duration-300">
            <Laptop className="w-6 h-6 text-white stroke-2" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg md:text-xl tracking-tight leading-none text-white group-hover:text-blue-400 transition-colors">
              مركز حسن للإلكترونيات
            </h1>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">نظام إدارة ومسح المنتجات الذكي</p>
          </div>
        </div>

        {/* Database Status and Navigation buttons */}
        <div className="flex items-center gap-3 md:gap-5">
          
          {/* Connection Status Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 rounded-full border border-slate-700/60">
            {isRealDB ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold text-slate-300">متصل بـ Supabase</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[10px] font-bold text-slate-300">معاينة محلية</span>
              </>
            )}
          </div>

          {/* Admin Navigation/Login Button */}
          {isAdminView && adminEmail ? (
            <button
              onClick={onHomeClick}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs md:text-sm px-4 py-2.5 rounded-xl transition-all duration-300 cursor-pointer shadow-lg shadow-blue-500/10"
              title="العودة للصفحة الرئيسية"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الصفحة الرئيسية</span>
            </button>
          ) : adminEmail ? (
            <button
              onClick={onAdminClick}
              className="flex items-center gap-2 font-bold text-xs md:text-sm px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl transition-all duration-300 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>إدارة النظام</span>
            </button>
          ) : (
            <button
              onClick={onAdminClick}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs md:text-sm px-4 py-2.5 rounded-xl transition-all duration-300 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>دخول المشرف</span>
            </button>
          )}

        </div>

      </div>
    </header>
  );
}
