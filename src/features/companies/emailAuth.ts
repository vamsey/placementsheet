import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const authUrl='https://plrxzbqgrrsartaaryfz.supabase.co'
export const publishableKey='sb_publishable_C5wCTx3D56r5q9vjj0ruQw_YC08mBLV'
let client: SupabaseClient | undefined
export async function emailClient() {
 return client ??= createClient(authUrl,publishableKey)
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
 const {error}=await client.auth.signOut({scope:'local'})
 if(error)throw error
 location.replace('/sheet')
}
