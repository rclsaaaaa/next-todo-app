import { randomBytes, randomUUID, createHmac, createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'

const SESSION_COOKIE = 'next-todo-session'
const STATE_COOKIE = 'next-todo-passkey-state'
const SESSION_DAYS = 30

function secret() {
    const value = process.env.PASSKEY_SECRET || process.env.NEXTAUTH_SECRET
    if (!value && process.env.NODE_ENV === 'production') throw new Error('PASSKEY_SECRET must be configured in production')
    return value || 'local-development-only-secret'
}

export function hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex')
}

function sign(value: string) {
    return createHmac('sha256', secret()).update(value).digest('base64url')
}

export function encodeState(value: Record<string, string>) {
    const payload = Buffer.from(JSON.stringify(value)).toString('base64url')
    return `${payload}.${sign(payload)}`
}

export function decodeState(value?: string) {
    if (!value) return null
    const [payload, signature] = value.split('.')
    if (!payload || !signature) return null
    const expected = sign(payload)
    if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
    try { return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, string> } catch { return null }
}

export async function setPasskeyState(value: Record<string, string>) {
    const store = await cookies()
    store.set(STATE_COOKIE, encodeState(value), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 300, path: '/' })
}

export async function consumePasskeyState() {
    const store = await cookies()
    const state = decodeState(store.get(STATE_COOKIE)?.value)
    store.delete(STATE_COOKIE)
    return state
}

export async function createSession(userId: string) {
    const token = randomBytes(32).toString('base64url')
    await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 86400000) } })
    const store = await cookies()
    store.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: SESSION_DAYS * 86400, path: '/' })
}

export async function clearSession() {
    const store = await cookies()
    const token = store.get(SESSION_COOKIE)?.value
    if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } })
    store.delete(SESSION_COOKIE)
}

export async function getCurrentUser() {
    const token = (await cookies()).get(SESSION_COOKIE)?.value
    if (!token) return null
    const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } })
    if (!session || session.expiresAt <= new Date()) return null
    return session.user
}

export function newUserId() { return randomUUID() }
