import { db } from '../db'

export const DEMO_ID_PREFIX = 'demo-'

export function isDemoBookId(id: string): boolean {
  return id.startsWith(DEMO_ID_PREFIX)
}

export async function purgeDemoBooks(): Promise<void> {
  const all = await db.livros.toArray()
  const demoIds = all.filter((b) => isDemoBookId(b.id)).map((b) => b.id)
  if (demoIds.length === 0) return
  await db.transaction('rw', db.livros, async () => {
    for (const id of demoIds) await db.livros.delete(id)
  })
}

export async function hasNonDemoBooks(): Promise<boolean> {
  const all = await db.livros.toArray()
  return all.some((b) => !isDemoBookId(b.id))
}

export async function hasOnlyDemoBooks(): Promise<boolean> {
  const all = await db.livros.toArray()
  if (all.length === 0) return false
  return all.every((b) => isDemoBookId(b.id))
}