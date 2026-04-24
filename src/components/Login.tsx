import React, { useState } from 'react';
import { LogIn, Loader2, Sparkles } from 'lucide-react';
import { loginWithGoogle } from '../services/firebase';

interface LoginProps {
  isUnauthorized?: boolean;
}

export const Login: React.FC<LoginProps> = ({ isUnauthorized }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(isUnauthorized ? 'Tài khoản không có quyền truy cập hệ thống Tiệm Nhà Mị.' : null);

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError('Đăng nhập thất bại. Vui lòng thử lại.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl shadow-pink-100 overflow-hidden animate-in fade-in zoom-in duration-500">
        <div className="p-12 text-center space-y-8">
          <div className="inline-flex p-4 bg-pink-50 rounded-3xl text-pink-600 animate-bounce">
            <Sparkles size={40} />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Tiệm Nhà Mị</h1>
            <p className="text-slate-500 font-medium">Hệ thống quản lý trang phục chuyên nghiệp</p>
          </div>

          <div className="pt-4">
            <button
              onClick={handleLogin}
              disabled={isLoading}
              className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <>
                  <LogIn size={24} />
                  Tiếp tục với Google
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-rose-500 text-sm font-bold animate-pulse">{error}</p>
          )}

          <div className="pt-8 border-t border-slate-50">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              Bảo mật bởi Google Firebase
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
