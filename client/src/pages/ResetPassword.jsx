import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!password || password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Invalid or expired reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-12 px-4 md:px-12 font-sans">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center mx-auto mb-4">
            {done ? <CheckCircle2 size={28} /> : <KeyRound size={28} />}
          </div>
          <h1 className="text-2xl font-bold text-[#3a5a40]">
            {done ? 'Password updated' : 'Set a new password'}
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            {done
              ? 'Your password has been reset. You can now sign in with your new password.'
              : 'Choose a strong password of at least 8 characters.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          {done ? (
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="w-full bg-[#1f4e3b] hover:bg-[#153629] text-white py-3.5 rounded-full font-medium transition-colors"
            >
              Continue to Sign In
            </button>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-1.5">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Minimum 8 characters"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                />
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Re-enter your password"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                />
              </div>

              {error && <p className="text-xs text-red-500">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-3.5 rounded-full font-medium transition-colors"
              >
                {submitting ? 'Updating...' : 'Reset Password'}
              </button>

              <Link
                to="/account"
                className="block text-center text-xs font-semibold text-[#1f4e3b] hover:underline pt-1"
              >
                Back to sign in
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
