import { useSyncExternalStore } from 'react'

export interface WalletStatus { state: 'unknown' | 'disconnected' | 'connected'; address?: `0x${string}` }

const FLAG = 'gradpad:wallet'
const NONE: WalletStatus = { state: 'disconnected' }
const listeners = new Set<() => void>()
let status: WalletStatus | null = null
let openModal: (() => void) | null = null
let requested = false

/** True for visitors who connected before, so the wallet should load by itself. */
export function hasConnectedBefore(): boolean {
  try { return localStorage.getItem(FLAG) === '1' } catch { return false }
}

function read(): WalletStatus {
  status ??= hasConnectedBefore() ? { state: 'unknown' } : NONE
  return status
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
const emit = () => listeners.forEach(f => f())

export function setWalletStatus(next: WalletStatus) {
  if (next.state === read().state && next.address === read().address) return
  status = next
  try {
    if (next.state === 'connected') localStorage.setItem(FLAG, '1')
    if (next.state === 'disconnected') localStorage.removeItem(FLAG)
  } catch { /* Storage is blocked: the wallet just will not load by itself next time. */ }
  emit()
}

export function useWalletStatus(): WalletStatus {
  return useSyncExternalStore(subscribe, read, () => NONE)
}

/** Opens the wallet picker from anywhere, loading the wallet code first if needed. */
export function requestConnect() {
  requested = true
  if (openModal) { requested = false; openModal() }
  emit()
}
export function useConnectRequested(): boolean {
  return useSyncExternalStore(subscribe, () => requested, () => false)
}
export function registerModal(open: (() => void) | null) {
  openModal = open
  if (open && requested) { requested = false; open(); emit() }
}
