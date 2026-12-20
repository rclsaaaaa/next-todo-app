import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { NextResponse } from 'next/server'
import { consumePasskeyState, createSession, newUserId, setPasskeyState, clearSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { origin, rpID, rpName } from '@/lib/passkey'

type Context = { params: Promise<{ nextauth: string[] }> }

export async function POST(request: Request, context: Context) {
    const path = (await context.params).nextauth.join('/')

    if (path === 'logout') {
        await clearSession()
        return NextResponse.json({ ok: true })
    }

    if (path === 'passkey/register/options') {
        const body = await request.json().catch(() => ({}))
        const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : ''
        if (displayName.length < 1 || displayName.length > 80) return NextResponse.json({ error: '表示名を1〜80文字で入力してください' }, { status: 400 })
        const userId = newUserId()
        const options = await generateRegistrationOptions({
            rpName, rpID, userName: userId, userDisplayName: displayName,
            userID: new TextEncoder().encode(userId), attestationType: 'none',
            authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
            supportedAlgorithmIDs: [-7, -257],
        })
        await setPasskeyState({ kind: 'register', userId, displayName, challenge: options.challenge })
        return NextResponse.json(options)
    }

    if (path === 'passkey/register/verify') {
        const state = await consumePasskeyState()
        if (!state || state.kind !== 'register') return NextResponse.json({ error: '登録手続きの有効期限が切れています' }, { status: 400 })
        try {
            const response = await request.json() as RegistrationResponseJSON
            const verification = await verifyRegistrationResponse({ response, expectedChallenge: state.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true })
            if (!verification.verified || !verification.registrationInfo) return NextResponse.json({ error: 'パスキーを確認できませんでした' }, { status: 400 })
            const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo
            await prisma.user.create({ data: { id: state.userId, displayName: state.displayName, passkeys: { create: { id: credential.id, publicKey: Buffer.from(credential.publicKey), counter: credential.counter, transports: credential.transports?.join(',') || null, deviceType: credentialDeviceType, backedUp: credentialBackedUp } } } })
            await createSession(state.userId)
            return NextResponse.json({ ok: true })
        } catch (error) {
            console.error('Passkey registration failed', error)
            return NextResponse.json({ error: 'パスキー登録に失敗しました' }, { status: 400 })
        }
    }

    if (path === 'passkey/authenticate/options') {
        const options = await generateAuthenticationOptions({ rpID, userVerification: 'required', allowCredentials: [] })
        await setPasskeyState({ kind: 'authenticate', challenge: options.challenge })
        return NextResponse.json(options)
    }

    if (path === 'passkey/authenticate/verify') {
        const state = await consumePasskeyState()
        if (!state || state.kind !== 'authenticate') return NextResponse.json({ error: 'ログイン手続きの有効期限が切れています' }, { status: 400 })
        try {
            const response = await request.json() as AuthenticationResponseJSON
            const passkey = await prisma.passkey.findUnique({ where: { id: response.id } })
            if (!passkey) return NextResponse.json({ error: 'このパスキーは登録されていません' }, { status: 401 })
            const verification = await verifyAuthenticationResponse({ response, expectedChallenge: state.challenge, expectedOrigin: origin, expectedRPID: rpID, credential: { id: passkey.id, publicKey: new Uint8Array(passkey.publicKey), counter: passkey.counter }, requireUserVerification: true })
            if (!verification.verified) return NextResponse.json({ error: 'パスキーを確認できませんでした' }, { status: 401 })
            await prisma.passkey.update({ where: { id: passkey.id }, data: { counter: verification.authenticationInfo.newCounter, lastUsedAt: new Date() } })
            await createSession(passkey.userId)
            return NextResponse.json({ ok: true })
        } catch (error) {
            console.error('Passkey authentication failed', error)
            return NextResponse.json({ error: 'パスキー認証に失敗しました' }, { status: 401 })
        }
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 })
}
