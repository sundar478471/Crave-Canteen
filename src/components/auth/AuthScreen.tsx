import React, { useState } from 'react';
import { User, UserRole } from '../../types';
import { serverApi } from '../../services/api/serverApi';
import {
  Mail, Lock, Eye, EyeOff, AlertCircle,
  CheckCircle2, Loader2, GraduationCap, UserCheck, ChefHat,
  Utensils, ShieldCheck, UserPlus, Building2, Hash, Phone
} from 'lucide-react';
import { ThemeSelector } from '../common/ThemeSelector';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

export type SelectedRoleType = 'STUDENT' | 'FACULTY' | 'KITCHEN';
type AuthMode = 'LOGIN' | 'REGISTER';

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [authMode, setAuthMode] = useState<AuthMode>('LOGIN');
  const [selectedRole, setSelectedRole] = useState<SelectedRoleType>('STUDENT');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const validateEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !validateEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsProcessing(true);
    try {
      const { user } = await serverApi.login(cleanEmail, password);

      let isRoleMatching = false;
      if (selectedRole === 'STUDENT') {
        isRoleMatching = user.role === UserRole.STUDENT || user.role === UserRole.CUSTOMER;
      } else if (selectedRole === 'FACULTY') {
        isRoleMatching = user.role === UserRole.FACULTY;
      } else if (selectedRole === 'KITCHEN') {
        isRoleMatching = [
          UserRole.STAFF,
          UserRole.KITCHEN_STAFF,
          UserRole.COUNTER_STAFF,
          UserRole.CANTEEN_MANAGER,
          UserRole.VENDOR_ADMIN,
          UserRole.ADMIN,
          UserRole.SUPER_ADMIN,
        ].includes(user.role);
      }

      if (!isRoleMatching) {
        await serverApi.logout();
        setError(`This account (${user.role}) does not belong to the selected ${selectedRole.toLowerCase()} portal.`);
        return;
      }

      onLogin(user);
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!validateEmail(cleanEmail)) {
      setError('Please enter a valid campus email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords not matching.');
      return;
    }

    setIsProcessing(true);
    try {
      const { user } = await serverApi.registerStudent({
        name: cleanName,
        email: cleanEmail,
        password,
        studentId: studentId.trim() || undefined,
        department: department.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
      });
      setSuccess('Account created! Redirecting to student portal...');
      onLogin(user);
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setError(null);
    setSuccess(null);
    if (mode === 'REGISTER') {
      setSelectedRole('STUDENT');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#fafaf9] dark:bg-[#0c0d10] text-zinc-900 dark:text-zinc-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-orange-700 dark:bg-orange-600 text-white flex items-center justify-center">
            <Utensils className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight">CraveCanteen</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Campus Dining &amp; Kitchen Hub</p>
          </div>
        </div>
        <ThemeSelector />
      </header>

      {/* Main Auth Card */}
      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Info Panel */}
        <div className="lg:col-span-5 space-y-5 hidden lg:block">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-900 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Campus Ordering
          </div>
          <h2 className="text-2xl font-semibold leading-snug tracking-tight text-zinc-900 dark:text-zinc-100">
            Order ahead and verify pickup with single-use counter tokens.
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Real-time portion availability, counter arrival verification, and live kitchen preparation tracking from Booked to Collected.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Order lifecycle</p>
              <p className="text-sm font-medium mt-1">Booked → Arrived → Ready</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Checkout</p>
              <p className="text-sm font-medium mt-1">Razorpay UPI QR &amp; Counter</p>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7 bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
          {/* Auth Mode Toggle */}
          <div className="flex rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 mb-6 border border-zinc-200 dark:border-zinc-800" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'LOGIN'}
              onClick={() => switchMode('LOGIN')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                authMode === 'LOGIN'
                  ? 'bg-white dark:bg-[#14161b] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'REGISTER'}
              onClick={() => switchMode('REGISTER')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                authMode === 'REGISTER'
                  ? 'bg-white dark:bg-[#14161b] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Student Register
            </button>
          </div>

          {authMode === 'LOGIN' && (
            <div className="mb-5">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                Select portal
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'STUDENT', label: 'Student', icon: GraduationCap },
                    { id: 'FACULTY', label: 'Faculty', icon: UserCheck },
                    { id: 'KITCHEN', label: 'Kitchen / Admin', icon: ChefHat },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(id);
                      setError(null);
                    }}
                    className={`flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-medium transition-colors ${
                      selectedRole === id
                        ? 'border-orange-700 dark:border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div role="status" className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2.5 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={authMode === 'LOGIN' ? handleLoginSubmit : handleRegisterSubmit} className="space-y-4" noValidate>
            {authMode === 'REGISTER' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Chen"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-student-id" className="block text-sm font-medium mb-1.5">
                      Student ID
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="auth-student-id"
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="STU-2026-001"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-dept" className="block text-sm font-medium mb-1.5">
                      Department
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="auth-dept"
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="Computer Science"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-phone" className="block text-sm font-medium mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      id="auth-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@cravecanteen.edu"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={authMode === 'LOGIN' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === 'REGISTER' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authMode === 'REGISTER' && (
              <div>
                <label htmlFor="auth-confirm-password" className="block text-sm font-medium mb-1.5">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    aria-invalid={confirmPassword.length > 0 && password !== confirmPassword}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 text-sm ${
                      confirmPassword.length > 0 && password !== confirmPassword
                        ? 'border-rose-500 focus:ring-rose-500'
                        : confirmPassword.length > 0 && password === confirmPassword
                        ? 'border-emerald-500 focus:ring-emerald-500'
                        : 'border-slate-300 dark:border-slate-700 focus:ring-purple-500'
                    }`}
                  />
                </div>
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                    Passwords not matching
                  </p>
                )}
                {confirmPassword.length > 0 && password === confirmPassword && (
                  <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Passwords match
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-2.5 px-4 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {authMode === 'LOGIN' ? 'Signing In...' : 'Creating Account...'}
                </>
              ) : authMode === 'LOGIN' ? (
                `Sign In to ${selectedRole === 'KITCHEN' ? 'Kitchen / Admin' : selectedRole.charAt(0) + selectedRole.slice(1).toLowerCase()} Portal`
              ) : (
                'Create Student Account'
              )}
            </button>
          </form>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-center text-xs text-slate-500 dark:text-slate-400">
        Crave Canteen (P040) • Team Visioneers • Authenticated via HTTP-only Server Sessions
      </footer>
    </div>
  );
};

export default AuthScreen;
