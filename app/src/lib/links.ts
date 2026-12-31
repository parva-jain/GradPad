export const REPO = 'https://github.com/parva-jain/GradPad'
export const source = (path: string) => `${REPO}/blob/main/${path}`
export const basescan = (address: string) => `https://basescan.org/address/${address}`
export const basescanTx = (hash: string) => `https://basescan.org/tx/${hash}`
