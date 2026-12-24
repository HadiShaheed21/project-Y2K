'use client'

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import {
  getWishlist, addToWishlist, removeFromWishlist,
  getWishlistCount, toggleWishlist, saveWishlist,
} from '@/lib/wishlist'
import { getSupabasePublicConfig } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/client'

interface WishlistContextType {
  ids: string[]
  count: number
  add: (productId: string) => void
  remove: (productId: string) => void
  toggle: (productId: string) => void
  isIn: (productId: string) => boolean
}

const WishlistContext = createContext<WishlistContextType | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  // Keep the server and initial browser render identical; localStorage is restored after hydration.
  const [ids, setIds] = useState<string[]>([])
  const [count, setCount] = useState(0)

  const syncFromStorage = useCallback(() => {
    const storedIds = getWishlist()
    setIds(storedIds)
    setCount(getWishlistCount())
  }, [])

  useEffect(() => {
    const frame = window.requestAnimationFrame(syncFromStorage)
    return () => window.cancelAnimationFrame(frame)
  }, [syncFromStorage])

  useEffect(() => {
    if (!getSupabasePublicConfig()) return
    const client = createClient()
    let active = true
    let authenticated = false
    async function mergeSavedWishlist() {
      const { data: { user } } = await client.auth.getUser()
      if (!active || !user) return
      authenticated = true
      const [catalog, saved] = await Promise.all([
        client.from('products').select('id,legacy_id'),
        client.from('customer_wishlists').select('product_id').eq('user_id', user.id),
      ])
      if (!active || catalog.error || saved.error) return
      const rows = catalog.data || []
      const remoteIds = (saved.data || []).map(row => rows.find(product => product.id === row.product_id)).filter(Boolean).map(product => product!.legacy_id || product!.id)
      const merged = Array.from(new Set([...getWishlist(), ...remoteIds]))
      saveWishlist(merged)
      syncFromStorage()
      const existing = new Set((saved.data || []).map(row => row.product_id))
      const missing = merged.map(id => rows.find(product => product.legacy_id === id || product.id === id)?.id).filter((id): id is string => !!id && !existing.has(id))
      if (missing.length) await client.from('customer_wishlists').upsert(missing.map(product_id => ({ user_id: user.id, product_id })), { onConflict: 'user_id,product_id' })
    }
    void mergeSavedWishlist()
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' && session?.user) authenticated = true
      if (event === 'SIGNED_IN' && session?.user) { authenticated = true; window.setTimeout(() => void mergeSavedWishlist(), 0) }
      if (event === 'SIGNED_OUT' && authenticated) { authenticated = false; saveWishlist([]); syncFromStorage() }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [syncFromStorage])

  const persist = useCallback(async (productId: string, selected: boolean) => {
    if (!getSupabasePublicConfig()) return
    const client = createClient()
    const { data: { user } } = await client.auth.getUser()
    if (!user) return
    const { data: catalog } = await client.from('products').select('id,legacy_id')
    const id = catalog?.find(product => product.legacy_id === productId || product.id === productId)?.id
    if (!id) return
    if (selected) await client.from('customer_wishlists').upsert({ user_id: user.id, product_id: id }, { onConflict: 'user_id,product_id' })
    else await client.from('customer_wishlists').delete().eq('user_id', user.id).eq('product_id', id)
  }, [])

  const add = useCallback((productId: string) => {
    addToWishlist(productId)
    syncFromStorage()
    void persist(productId, true)
  }, [syncFromStorage, persist])

  const remove = useCallback((productId: string) => {
    removeFromWishlist(productId)
    syncFromStorage()
    void persist(productId, false)
  }, [syncFromStorage, persist])

  const toggle = useCallback((productId: string) => {
    const selected = !getWishlist().includes(productId)
    toggleWishlist(productId)
    syncFromStorage()
    void persist(productId, selected)
  }, [syncFromStorage, persist])

  const isIn = useCallback((productId: string) => {
    return ids.includes(productId)
  }, [ids])

  return (
    <WishlistContext.Provider value={{ ids, count, add, remove, toggle, isIn }}>
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist must be used within WishlistProvider')
  return context
}
