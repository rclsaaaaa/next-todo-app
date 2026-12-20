'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogOut } from 'lucide-react'

export function Header() {
    const [busy, setBusy] = useState(false)
    const pathname = usePathname()
    const isLoginPage = pathname === '/login'
    const logout = async () => {
        setBusy(true)
        await fetch('/api/auth/logout', { method: 'POST' })
        window.location.href = '/login'
    }

    return (
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
            <div className="container mx-auto flex items-center justify-between h-16 px-4">
                <Link href="/" className="text-xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                    NextTodo
                </Link>
                {!isLoginPage && (
                    <div className="flex items-center gap-4">
                        <span className="text-sm text-slate-600 hidden sm:block">パスキー認証</span>
                        <button
                            onClick={logout}
                            className="flex items-center gap-2 text-sm text-slate-500 hover:text-primary transition-colors"
                        >
                            <LogOut size={16} />
                            {busy ? 'ログアウト中…' : 'ログアウト'}
                        </button>
                    </div>
                )}
            </div>
        </header>
    )
}
