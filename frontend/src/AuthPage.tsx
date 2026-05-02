// src/AuthPage.tsx — Login & Sign Up pages

import { useState } from 'react'
import type { FormEvent } from 'react'
import { loginUser, registerUser } from './api'

type AuthMode = 'login' | 'register'

interface AuthPageProps {
  onAuthSuccess: (token: string) => void
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [mode, setMode]       = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail]     = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError]     = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function switchMode(next: AuthMode) {
    setMode(next)
    setError(null)
    setUsername('')
    setEmail('')
    setPassword('')
    setConfirm('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (mode === 'register') {
      if (password !== confirm) {
        setError('Passwords do not match.')
        return
      }
      if (!email.trim()) {
        setError('Email is required.')
        return
      }
    }

    setLoading(true)
    try {
      if (mode === 'login') {
        const token = await loginUser(username, password)
        sessionStorage.setItem('vk_token', token)
        onAuthSuccess(token)
      } else {
        await registerUser(username, email, password)
        // Auto-login after registration
        const token = await loginUser(username, password)
        sessionStorage.setItem('vk_token', token)
        onAuthSuccess(token)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <div className="auth-shell">
      {/* Ambient runes */}
      <div className="auth-rune auth-rune--tl" aria-hidden>⚔</div>
      <div className="auth-rune auth-rune--br" aria-hidden>⚔</div>

      <div className="auth-card">
        {/* Logo */}
        <div className="auth-logo">⚔</div>
        <h1 className="auth-title">VIBEKODERY</h1>
        <p className="auth-subtitle">
          {isLogin ? 'Enter the realm' : 'Begin your legend'}
        </p>

        {/* Mode tabs */}
        <div className="auth-tabs" role="tablist">
          <button
            id="auth-tab-login"
            role="tab"
            aria-selected={isLogin}
            className={`auth-tab${isLogin ? ' active' : ''}`}
            onClick={() => switchMode('login')}
            type="button"
          >
            Log In
          </button>
          <button
            id="auth-tab-register"
            role="tab"
            aria-selected={!isLogin}
            className={`auth-tab${!isLogin ? ' active' : ''}`}
            onClick={() => switchMode('register')}
            type="button"
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form id="auth-form" className="auth-form" onSubmit={handleSubmit} noValidate>

          <div className="auth-field">
            <label className="auth-label" htmlFor="auth-username">Username</label>
            <input
              id="auth-username"
              className="auth-input"
              type="text"
              autoComplete={isLogin ? 'username' : 'off'}
              placeholder="hero_alice"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {/* Email — register only */}
          {!isLogin && (
            <div className="auth-field">
              <label className="auth-label" htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                className="auth-input"
                type="email"
                autoComplete="email"
                placeholder="hero@realm.io"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          )}

          <div className="auth-field">
            <label className="auth-label" htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="auth-input"
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {/* Confirm password — register only */}
          {!isLogin && (
            <div className="auth-field">
              <label className="auth-label" htmlFor="auth-confirm">Confirm Password</label>
              <input
                id="auth-confirm"
                className="auth-input"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <div id="auth-error" className="auth-error" role="alert">
              ⚠ {error}
            </div>
          )}

          <button
            id="auth-submit"
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? '⚔ Loading…'
              : isLogin ? '⚔ Enter the Realm' : '⚔ Begin Legend'}
          </button>
        </form>

        {/* Footer link */}
        <p className="auth-footer">
          {isLogin ? "No account yet? " : 'Already a hero? '}
          <button
            id={isLogin ? 'auth-goto-register' : 'auth-goto-login'}
            type="button"
            className="auth-switch-link"
            onClick={() => switchMode(isLogin ? 'register' : 'login')}
          >
            {isLogin ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  )
}
