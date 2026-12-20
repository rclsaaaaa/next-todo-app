'use client'

import { useEffect, useState } from 'react'
import { startAuthentication, startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser'

export default function LoginPage() {
    const [displayName, setDisplayName] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [supported, setSupported] = useState(false)

    useEffect(() => {
        setSupported(browserSupportsWebAuthn())
    }, [])
    const login = async () => {
        setBusy(true); setError('')
        try {
            const options = await fetch('/api/auth/passkey/authenticate/options', { method: 'POST' }).then((r) => r.json())
            const response = await startAuthentication({ optionsJSON: options })
            const result = await fetch('/api/auth/passkey/authenticate/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(response) }).then((r) => r.json())
            if (!result.ok) throw new Error(result.error || 'ログインに失敗しました')
            window.location.href = '/'
        } catch (e) { setError(e instanceof Error ? e.message : 'ログインに失敗しました') } finally { setBusy(false) }
    }
    const register = async () => {
        setBusy(true); setError('')
        try {
            const options = await fetch('/api/auth/passkey/register/options', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ displayName }) }).then((r) => r.json())
            if (!options.challenge) throw new Error(options.error || '登録を開始できませんでした')
            const response = await startRegistration({ optionsJSON: options })
            const result = await fetch('/api/auth/passkey/register/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(response) }).then((r) => r.json())
            if (!result.ok) throw new Error(result.error || '登録に失敗しました')
            window.location.href = '/'
        } catch (e) { setError(e instanceof Error ? e.message : '登録に失敗しました') } finally { setBusy(false) }
    }
    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-slate-50">
            {/* Background gradients */}
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-50 via-white to-blue-50 -z-10"></div>
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-200/40 rounded-full blur-[100px]"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-200/40 rounded-full blur-[100px]"></div>

            <div className="glass-panel w-full max-w-md p-8 rounded-2xl">
                <h1 className="text-3xl font-bold text-center mb-2 text-slate-800">パスキーでログイン</h1>
                <p className="text-center text-slate-500 mb-8">指紋認証、顔認証、端末 PIN で安全に利用できます。</p>
                {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

                <button
                    onClick={login}
                    disabled={busy || !supported}
                    className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 rounded-xl px-6 py-3.5 text-slate-700 font-medium hover:bg-slate-50 hover:border-slate-300 hover:shadow-md transition-all duration-200 shadow-sm"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    {busy ? '確認中…' : 'パスキーでログイン'}
                </button>
                <div className="border-t border-slate-200 mt-6 pt-6">
                    <label className="block text-sm font-medium text-slate-600 mb-2">初回登録する表示名</label>
                    <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input-field mb-3" placeholder="例: 太郎" maxLength={80} />
                    <button onClick={register} disabled={busy || !displayName.trim() || !supported} className="w-full rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">新しいパスキーを登録</button>
                </div>
            </div>
        </div>
    )
}
