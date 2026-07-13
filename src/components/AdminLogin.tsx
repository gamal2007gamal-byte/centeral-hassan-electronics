import React, { useState, useEffect } from 'react';
import { dbService } from '../lib/supabase';
import { User, Lock, Mail, ShieldAlert, KeyRound, ArrowRight } from 'lucide-react';

interface AdminLoginProps {
  onLoginSuccess: (email: string) => void;
  onClose: () => void;
}

export default function AdminLogin({ onLoginSuccess, onClose }: AdminLoginProps) {
  const [isFirstRun, setIsFirstRun] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    // Check if an admin account exists
    const adminExists = dbService.hasAdminAccount();
    setIsFirstRun(!adminExists);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('الرجاء إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    setLoading(true);

    try {
      if (isFirstRun) {
        // Validation for registration
        if (password.length < 6) {
          setErrorMsg('يجب أن تكون كلمة المرور مكونة من 6 أحرف على الأقل.');
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setErrorMsg('كلمتا المرور غير متطابقتين.');
          setLoading(false);
          return;
        }

        const success = await dbService.createInitialAdmin(email, password);
        if (success) {
          setSuccessMsg('تم إنشاء حساب المشرف الأول بنجاح! جاري تسجيل الدخول...');
          setTimeout(async () => {
            try {
              await dbService.loginAdmin(email, password);
              onLoginSuccess(email);
            } catch (err: any) {
              setErrorMsg(err.message || 'حدث خطأ أثناء تسجيل الدخول التلقائي.');
              setIsFirstRun(false); // switch to login form
            } finally {
              setLoading(false);
            }
          }, 1500);
        } else {
          setErrorMsg('تعذر إنشاء الحساب. يرجى المحاولة لاحقاً.');
          setLoading(false);
        }
      } else {
        // Standard authentication
        const success = await dbService.loginAdmin(email, password);
        if (success) {
          onLoginSuccess(email);
        } else {
          setErrorMsg('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        }
        setLoading(false);
      }
    } catch (err: any) {
      console.error('Authentication error:', err);
      setErrorMsg(err.message || 'حدث خطأ غير متوقع أثناء العملية.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 flex flex-col">
        
        {/* Top visual banner */}
        <div className="bg-slate-950 p-8 text-white relative overflow-hidden flex flex-col items-center text-center">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 via-transparent to-transparent opacity-50"></div>
          
          <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20 mb-4 z-10">
            <KeyRound className="w-7 h-7 text-blue-400" />
          </div>

          <h3 className="text-xl font-extrabold z-10">بوابة الإدارة والمشرفين</h3>
          <p className="text-xs text-slate-400 mt-1 z-10 leading-relaxed max-w-[260px]">
            {isFirstRun 
              ? 'إنشاء حساب مشرف جديد أو استبدال الحساب القديم على النظام.' 
              : 'الرجاء تسجيل الدخول للوصول إلى لوحة تحكم وإدارة المنتجات.'}
          </p>
        </div>

        {/* Form area */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 flex flex-col gap-5">
          
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-xl flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs p-3.5 rounded-xl">
              {successMsg}
            </div>
          )}

          {/* Email input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              البريد الإلكتروني
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
              disabled={loading}
              className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
            />
          </div>

          {/* Password input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              كلمة المرور
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
              className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
            />
          </div>

          {/* Confirm Password input (only shown if first run setup) */}
          {isFirstRun && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                تأكيد كلمة المرور
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required={isFirstRun}
                disabled={loading}
                className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>
          )}

          {/* Action buttons */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-300 text-white font-bold py-3 px-4 rounded-xl text-sm transition-colors shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : isFirstRun ? (
              'إنشاء حساب المشرف والبدء'
            ) : (
              'تسجيل الدخول'
            )}
          </button>

          {/* Toggle option for creating/resetting admin */}
          <div className="text-center -mt-1 mb-1">
            <button
              type="button"
              onClick={() => {
                setIsFirstRun(!isFirstRun);
                setErrorMsg('');
                setSuccessMsg('');
              }}
              disabled={loading}
              className="text-xs text-blue-600 hover:text-blue-700 font-bold underline transition-colors cursor-pointer"
            >
              {isFirstRun 
                ? 'لديك حساب بالفعل؟ تسجيل الدخول' 
                : 'إنشاء حساب مشرف جديد / إعادة تعيين الحساب'}
            </button>
          </div>

          {/* Return button */}
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-full text-slate-500 hover:text-slate-800 text-xs font-bold py-2 flex items-center justify-center gap-1.5 transition-colors border-t border-slate-100/80 pt-4"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            العودة إلى الصفحة الرئيسية للزوار
          </button>
        </form>

        {/* Database notice connection */}
        <div className="bg-slate-50 border-t border-slate-100 p-4 text-center">
          <span className="text-[10px] text-slate-400 leading-normal font-sans">
            {dbService.isRealSupabase()
              ? 'موصول بقاعدة بيانات سحابية آمنة (Supabase)'
              : 'نظام حماية داخلي نشط ومؤمن محلياً'}
          </span>
        </div>
      </div>
    </div>
  );
}
