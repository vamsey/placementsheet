import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined
export async function emailClient() {
 return client ??= createClient('https://plrxzbqgrrsartaaryfz.supabase.co','sb_publishable_C5wCTx3D56r5q9vjj0ruQw_YC08mBLV')
}

export async function accountFetch(path: string, options?: RequestInit) {
 const client = await emailClient()
 const session = client && (await client.auth.getSession()).data.session
 const headers = new Headers(options?.headers)
 if (session) headers.set('Authorization', 'Bearer ' + session.access_token)
 return fetch(path, { ...options, headers })
}

export async function signOut() {
 const client = await emailClient()
 if (client) await client.auth.signOut({scope:'local'})
 location.assign('/sheet')
}
