import React, { useState } from 'react';
import { 
  Calculator, 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  AlertCircle,
  ChevronLeft
} from 'lucide-react';
import { 
  signInWithGoogle, 
  signInWithEmail, 
  signUpWithEmail, 
  resetPassword,
  initializeGoogleProfile,
  getUserProfile,
  db
} from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { UserRole } from '../types';

interface AuthPageProps {
  onLoginSuccess?: () => void;
}

type AuthMode = 'signin' | 'signup' | 'forgot-password';

export default function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [role, setRole] = useState<UserRole>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const resetStates = () => {
    setError(null);
    setMessage(null);
  };

  const handleGoogleLogin = async () => {
    resetStates();
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      const profile = await initializeGoogleProfile(result.user);
      
      if (profile === 'DENIED') {
        setError('Access Denied - Contact Administrator. Your email must be registered by an admin first.');
        return;
      }

      onLoginSuccess?.();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google login failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetStates();
    setLoading(true);

    try {
      if (mode === 'signin') {
        const result = await signInWithEmail(email, password);
        // Also check if they have a profile, if not, check authorization
        const profile = await getUserProfile(result.user.uid);
        if (!profile) {
          setError('Access Denied - Your account profile was not initialized properly.');
          return;
        }
        onLoginSuccess?.();
      } else if (mode === 'signup') {
        if (!name) throw new Error('Full name is required');
        
        // Use the refined signUpWithEmail which handles auth and authorization in sequence
        await signUpWithEmail(email, password, name, role);
        onLoginSuccess?.();
      } else if (mode === 'forgot-password') {
        await resetPassword(email);
        setMessage('Password reset link sent to your email.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Header Logo Area */}
        <div className="p-8 text-center bg-white border-b border-slate-50">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-blue-600 rounded-3xl text-white shadow-lg">
              <Calculator className="w-10 h-10" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none">Salary Ledger</h1>
          <p className="text-slate-500 mt-2 text-xs font-bold uppercase tracking-widest">Workspace Cloud Ledger</p>
        </div>

        <div className="p-8 space-y-6">
          {/* Action Choice Buttons (Switch Mode) */}
          {mode !== 'forgot-password' && (
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => { setMode('signin'); resetStates(); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${mode === 'signin' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
              >
                Sign In
              </button>
              <button 
                onClick={() => { setMode('signup'); resetStates(); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${mode === 'signup' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
              >
                Create Account
              </button>
            </div>
          )}

          {mode === 'forgot-password' && (
            <button 
              onClick={() => { setMode('signin'); resetStates(); }}
              className="flex items-center gap-2 text-blue-600 text-xs font-bold hover:underline"
            >
              <ChevronLeft className="w-4 h-4" /> Back to Sign In
            </button>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Account Role</label>
                  <div className="flex bg-slate-100 p-1 rounded-xl">
                    <button 
                      type="button"
                      onClick={() => setRole('admin')}
                      className={`flex-1 py-2 text-[10px] font-bold rounded-lg transition ${role === 'admin' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                    >
                      Admin
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRole('employee')}
                      className={`flex-1 py-2 text-[10px] font-bold rounded-lg transition ${role === 'employee' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                    >
                      Employee
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    required 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe" 
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
                </div>
              </div>
            </>
          )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="email" 
                  required 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com" 
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                />
              </div>
            </div>

            {mode !== 'forgot-password' && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Password</label>
                  {mode === 'signin' && (
                    <button 
                      type="button"
                      onClick={() => setMode('forgot-password')}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="password" 
                    required 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 items-center text-rose-600 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <p className="text-[11px] font-bold leading-tight">{error}</p>
              </div>
            )}

            {message && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex gap-2 items-center text-emerald-600">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <p className="text-[11px] font-bold leading-tight">{message}</p>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-blue-500/30 cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{mode === 'signin' ? 'Sign Into Workspace' : mode === 'signup' ? 'Create My Account' : 'Send Reset Link'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Social Login Separator */}
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
              <span className="px-3 bg-white text-slate-400">Or continue with</span>
            </div>
          </div>

          {/* Google Button */}
          <button 
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-700 font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-3xs group cursor-pointer"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/layout/google.svg" alt="Google" className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="text-sm">Sign In with Google</span>
          </button>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Secured by Firebase Authentication</p>
        </div>
      </div>
    </div>
  );
}
