'use client';

import {
  useState,
  useEffect,
  Suspense } from 'react';
import { useRouter,
  useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Car,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Invalid reset link');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      setSuccess(true);
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push('/autocityPro/login');
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-ac-page text-ac-text flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-ac-panel rounded-xl border border-ac-border shadow-sm p-6 sm:p-8 text-center">
            <AlertCircle className="w-16 h-16 text-ac-negative mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-ac-text mb-4">Invalid Reset Link</h2>
            <p className="text-ac-muted mb-6">
              This password reset link is invalid or has expired.
            </p>
            <Link
              href="/autocityPro/login"
              className="inline-block bg-ac-action text-ac-on-accent px-6 py-3 rounded-lg font-semibold hover:brightness-110 transition"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-ac-page text-ac-text flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-ac-panel rounded-xl border border-ac-border shadow-sm p-6 sm:p-8 text-center">
            <div className="w-16 h-16 bg-ac-raised rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-ac-positive" />
            </div>
            <h2 className="text-2xl font-bold text-ac-text mb-4">Password Reset Successful!</h2>
            <p className="text-ac-muted mb-6">
              Your password has been reset successfully. Redirecting to login...
            </p>
            <div className="flex justify-center">
              <div className="w-8 h-8 border-4 border-ac-link border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ac-page text-ac-text flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-ac-panel rounded-full mb-4">
            <Car className="h-8 w-8 text-ac-link" />
          </div>
          <h1 className="text-3xl font-bold text-ac-text mb-2">AutoCity</h1>
          <p className="text-ac-muted">Reset Your Password</p>
        </div>

        {/* Reset Password Form */}
        <div className="bg-ac-panel rounded-xl border border-ac-border shadow-sm p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-ac-text mb-2">Create New Password</h2>
          <p className="text-ac-muted mb-6">
            Enter your new password below
          </p>

          {error && (
            <div className="bg-ac-panel border border-ac-negative text-ac-negative px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-ac-text mb-2">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-ac-muted" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 w-full px-4 py-3 border border-ac-border bg-ac-panel text-ac-text rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent"
                  placeholder="Enter new password (min 4 characters)"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-ac-muted hover:text-ac-muted"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-ac-text mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-ac-muted" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 pr-10 w-full px-4 py-3 border border-ac-border bg-ac-panel text-ac-text rounded-lg focus:ring-2 focus:ring-ac-link focus:border-transparent"
                  placeholder="Confirm new password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide password confirmation" : "Show password confirmation"}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-ac-muted hover:text-ac-muted"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Password Requirements */}
            <div className="bg-ac-raised border border-ac-border rounded-lg p-3">
              <p className="text-sm font-medium text-ac-text mb-2">Password Requirements:</p>
              <ul className="text-xs text-ac-muted space-y-1">
                <li className={password.length >= 4 ? 'text-ac-positive' : ''}>
                  • Minimum 4 characters
                </li>
                <li className={password === confirmPassword && password ? 'text-ac-positive' : ''}>
                  • Passwords must match
                </li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ac-action text-ac-on-accent py-3 rounded-lg font-semibold hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Resetting Password...' : 'Reset Password'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/autocityPro/login" className="text-sm text-ac-link hover:underline">
              ← Back to Login
            </Link>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-ac-muted text-sm mt-8">
          For support, contact your system administrator
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-ac-page text-ac-text flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-ac-link border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}