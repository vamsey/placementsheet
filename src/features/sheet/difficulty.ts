import catalog from '../../../data/problem-difficulties.json'

export type Difficulty = 'Easy' | 'Medium' | 'Hard'
type Item = { id: string; adminDifficulty?: string; link?: { url: string } | null }
type Rating = { difficulty: Difficulty; source: 'LeetCode' | 'GeeksforGeeks' | 'Estimated' | 'Admin'; sourceDifficulty?: string; url?: string; rationale?: string }
const byId: Record<string, Rating> = catalog.ratings as Record<string, Rating>
const bySlug = new Map(Object.values(byId).filter(row => row.source === 'LeetCode').map(row => [new URL(row.url!).pathname.split('/')[2], row]))

export function difficultyDetails(item: Item): Rating {
 if (item.adminDifficulty && ['Easy', 'Medium', 'Hard'].includes(item.adminDifficulty)) return { difficulty: item.adminDifficulty as Difficulty, source: 'Admin', sourceDifficulty: item.adminDifficulty }
 if (Object.hasOwn(byId, item.id)) return byId[item.id]
 try {
  const url = new URL(item.link?.url || '')
  if (url.protocol === 'https:' && ['leetcode.com', 'www.leetcode.com'].includes(url.hostname)) {
   const slug = url.pathname.match(/^\/problems\/([a-z0-9-]+)\/?$/i)?.[1].toLowerCase()
   const rating = slug && bySlug.get(slug)
   if (rating) return rating
  }
 } catch { /* Missing or malformed destinations cannot establish a rating. */ }
 throw new Error(`Unreviewed difficulty for ${item.id}`)
}

export function difficultyOf(item: Item): Difficulty {
 return difficultyDetails(item).difficulty
}
