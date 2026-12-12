import tracker from './tracker.json'
import additions from './neetcode-additions.json'

type Item = typeof tracker.sections[number]['groups'][number]['items'][number] & { difficulty?: string }
type Group = { label: string; items: Item[] }

const sourceGroups = new Map(tracker.sections.flatMap(section => section.groups.map(group => [group.id, group.items.filter(item => item.kind === 'practice')] as const)))

const verifiedGfgDestinations: Record<string, string> = {
 w1d0i1: 'reverse-digit0316',
 w1d0i3: 'armstrong-numbers2727',
 w1d0i4: 'all-divisors-of-a-number',
 w1d0i5: 'prime-number2314',
 w1d0i6: 'gcd-of-two-numbers3459',
 w1d2i1: 'print-1-to-n-without-using-loops3621',
 w1d2i2: 'print-n-to-1-without-loop',
}

function practiceDestination(item: Item): Item {
 const direct = verifiedGfgDestinations[item.id]
 if (direct && item.provider && item.link) return { ...item, link: { kind: 'direct', url: 'https://www.geeksforgeeks.org/problems/' + direct + '/1' } }
 if (!item.provider || item.link?.kind !== 'search') return item
 const url = new URL(item.link.url)
 if (url.hostname !== 'duckduckgo.com') return item
 const query = url.searchParams.get('q')
 if (!query?.startsWith('\\')) return item
 url.searchParams.set('q', query.slice(1))
 return { ...item, link: { ...item.link, url: url.href } }
}

function pick(sourceId: string, indices?: number[]): Item[] {
 const items = sourceGroups.get(sourceId)?.map(practiceDestination)
 if (!items) throw new Error(`Missing source group: ${sourceId}`)
 return indices ? indices.map(index => {
  if (!items[index]) throw new Error(`Missing source entry: ${sourceId}/${index}`)
  return items[index]
 }) : items
}

function group(label: string, ...lists: Item[][]): Group { return { label, items: lists.flat() } }
function topic(id: string, title: string, groups: Group[]) {
 return { id, title, groups: groups.map((group, index) => ({ ...group, id: `${id}-${index + 1}` })) }
}

// Keep supplied question identities independent from their learning order.
const suppliedCurriculum = [
 topic('beginner', 'Beginner Problems', [
  group('Patterns', pick('w1d1')),
  group('Basic Maths', pick('w1d0')),
  group('Basic Hashing', pick('w1d3')),
  group('Basic Recursion', pick('w1d2')),
 ]),
 topic('sorting', 'Sorting', [group('Algorithms', pick('w1d4'), pick('w1d5'))]),
 topic('arrays', 'Arrays', [
  group('Fundamentals', pick('w2d1', [1]), pick('w2d0', [0, 1]), pick('w2d1', [5]), pick('w2d0', [4, 5])),
  group('Logic Building', pick('w2d0', [2, 3]), pick('w2d1', [0, 2, 3, 4, 6])),
  group('FAQs(Medium)', pick('w2d3'), pick('w2d4'), pick('w2d5', [0, 1]), pick('w3d0'), pick('w3d1', [1, 2]), pick('w3d2'), pick('w3d3', [2])),
  group('FAQs(Hard)', pick('w3d4'), pick('w3d5')),
 ]),
 topic('hashing', 'Hashing', [
  group('Problems', pick('w2d5', [2]), pick('w2d2'), pick('w3d3', [0]), pick('w3d1', [0]), pick('w3d3', [1])),
 ]),
 topic('binary-search', 'Binary Search', [
  group('Fundamentals', pick('w4d0', [0, 1, 2])),
  group('Logic Building', pick('w4d0', [3, 4]), pick('w4d1'), pick('w4d2')),
  group('On answers', pick('w4d3'), pick('w4d4', [0, 1, 3]), pick('w4d5', [0, 1])),
  group('FAQs', pick('w4d4', [2]), pick('w4d5', [2, 3])),
  group('2D Arrays', pick('w4d6')),
 ]),
 topic('strings', 'Strings (Basic and Medium)', [
  group('Parentheses', pick('w5d0', [0])),
  group('String Conversions', pick('w5d1', [4, 5])),
  group('Substring Problems', pick('w5d0', [1, 2, 3]), pick('w5d1', [0, 1, 2, 3])),
 ]),
 topic('recursion', 'Recursion', [
  group('Implementation Problems', pick('w5d3', [3])),
  group('Subsequence Pattern Problems', pick('w5d2'), pick('w5d3', [0, 1, 2])),
  group('FAQs (Medium)', pick('w5d4', [0, 1])),
  group('Hard', pick('w5d4', [2])),
  group('FAQs (Hard)', pick('w5d5')),
 ]),
 topic('linked-list', 'Linked-List', [
  group('Fundamentals (Single LL)', pick('w7d0', [0])),
  group('Fundamentals (Doubly LL)', pick('w7d0', [1])),
  group('Logic Building', pick('w7d1', [0, 1])),
  group('FAQs (Medium)', pick('w7d1', [2, 3, 4]), pick('w7d2'), pick('w7d3'), pick('w7d4')),
  group('FAQs (Hard)', pick('w7d5')),
  group('FAQS (DLL)', pick('w7d0', [2])),
 ]),
 topic('bits', 'Bit Manipulation', [
  group('Bit Fundamentals', pick('w8d0')),
  group('Problems', pick('w8d1'), pick('w8d2', [0])),
 ]),
 topic('greedy', 'Greedy Algorithms', [
  group('Easy', pick('w10d3', [0, 1, 2, 3, 4])),
  group('Scheduling and Interval Problems', pick('w10d4', [0, 3]), pick('w10d5', [0, 2, 3])),
  group('Hard', pick('w10d4', [1, 2]), pick('w10d5', [1])),
 ]),
 topic('sliding-window', 'Sliding Window / 2 Pointer', [
  group('Longest and Smallest Window Problems', pick('w9d3'), pick('w9d4', [0]), pick('w9d5', [0, 2])),
  group('Counting Subarrays / Substrings Problems', pick('w9d4', [1, 2, 3]), pick('w9d5', [1])),
 ]),
 topic('stacks-queues', 'Stack / Queues', [
  group('Implementation', pick('w8d3'), pick('w8d4', [1])),
  group('Prefix, Infix and Postfix Conversions', pick('w8d4', [2, 3])),
  group('Monotonic Stack', pick('w8d5'), pick('w9d0'), pick('w9d1', [0, 1, 2, 3])),
  group('FAQs', pick('w8d4', [0]), pick('w9d2')),
 ]),
 topic('binary-trees', 'Binary Trees', [
  group('Theory/Traversals', pick('w12d0'), pick('w12d1')),
  group('Medium Problems', pick('w12d2', [0, 1, 2]), pick('w12d3', [0]), pick('w12d5', [0])),
  group('FAQs', pick('w12d2', [3]), pick('w12d3', [1, 2]), pick('w12d4'), pick('w12d5', [1, 2]), pick('w13d0'), pick('w13d1')),
  group('Construction Problems', pick('w13d2'), pick('w13d3', [0, 3])),
  group('Traversal in Constant Space', pick('w13d3', [1, 2])),
 ]),
 topic('bst', 'Binary Search Trees', [
  group('Theory and Basics', pick('w13d4')),
  group('Medium', pick('w13d5'), pick('w14d0'), pick('w14d1'), pick('w14d2')),
  group('FAQs', pick('w14d3'), pick('w14d4')),
 ]),
 topic('heaps', 'Heaps', [
  group('Theory and Implementation', pick('w10d0', [0])),
  group('FAQs', pick('w10d0', [1, 2, 3]), pick('w10d1'), pick('w10d2')),
 ]),
 topic('graphs', 'Graphs', [
  group('Theory and traversals', pick('w16d0')),
  group('Traversal Problems', pick('w16d1'), pick('w16d2', [1, 2, 3]), pick('w16d3', [0])),
  group('Cycles', pick('w16d2', [0]), pick('w16d3', [1, 2])),
  group('Hard Problems', pick('w16d4'), pick('w16d5', [0, 1])),
  group('Shortest Path Algorithms', pick('w16d5', [2]), pick('w17d0'), pick('w17d1'), pick('w17d2'), pick('w17d3')),
  group('Minimum Spanning Tree', pick('w17d4', [0, 1, 3])),
  group('Hard Problems II', pick('w17d4', [2]), pick('w17d5', [0, 1, 2, 3])),
  group('Additional Algorithms', pick('w17d5', [4, 5])),
 ]),
 topic('dp', 'Dynamic Programming', [
  group('Introduction', pick('w18d0', [0])),
  group('1D DP', pick('w18d0', [1, 2, 3, 4]), pick('w18d1', [0])),
  group('2D DP', pick('w18d1', [1])),
  group('DP on grids', pick('w18d2'), pick('w20d0', [1, 2])),
  group('DP on stocks', pick('w19d3')),
  group('DP on subsequences', pick('w18d3'), pick('w18d4'), pick('w18d5')),
  group('LIS', pick('w19d4')),
  group('DP on strings', pick('w19d0'), pick('w19d1'), pick('w19d2')),
  group('MCM DP', pick('w19d5'), pick('w20d0', [0])),
 ]),
 topic('tries', 'Tries', [
  group('Theory', pick('w20d1')),
  group('Problems', pick('w20d2')),
 ]),
 topic('advanced-strings', 'Strings (Advanced Algo)', [
  group('Medium Problems', pick('w20d4', [0, 1])),
  group('Advanced Problems (Less asked)', pick('w20d3'), pick('w20d4', [2])),
 ]),
 topic('maths', 'Maths', [group('Sieve of Eratosthenes', pick('w8d2', [1, 2]))]),
]

const suppliedItems = suppliedCurriculum.flatMap(topic => topic.groups.flatMap(group => group.items))
const intervalIds = ['w3d3i2', 'w10d5i3']
const pointerGroups = [
 { id: 'two-pointers-1', label: 'In-place updates & merging', ids: ['w2d0i3', 'w2d0i4', 'w2d0i5', 'w2d1i3', 'w3d4i0'] },
 { id: 'two-pointers-2', label: 'Pair sums & opposite ends', ids: ['w3d2i0', 'w3d2i1', 'w9d0i0'] },
]
const movedIds = new Set([...intervalIds, ...pointerGroups.flatMap(group => group.ids)])
const advancedGroupIds = new Set(['graphs-5', 'graphs-6', 'graphs-7', 'graphs-8'])
function suppliedById(id: string): Item {
 const item = suppliedItems.find(item => item.id === id)
 if (!item) throw new Error(`Missing supplied question: ${id}`)
 return item
}

const topics = new Map([
 ...suppliedCurriculum.map(topic => ({ ...topic, groups: topic.groups
  .filter(group => !advancedGroupIds.has(group.id))
  .map(group => ({ ...group, items: group.items.filter(item => !movedIds.has(item.id)) }))
  .filter(group => group.items.length),
 })),
 { id: 'two-pointers', title: 'Two Pointers', groups: pointerGroups.map(({ id, label, ids }) => ({ id, label, items: ids.map(suppliedById) })) },
 { id: 'intervals', title: 'Intervals', groups: [{ id: 'intervals-core', label: 'Interval basics', items: intervalIds.map(suppliedById) }] },
 { id: 'advanced-graphs', title: 'Advanced Graphs', groups: suppliedCurriculum.flatMap(topic => topic.groups.filter(group => advancedGroupIds.has(group.id))) },
].map(topic => [topic.id, topic]))

const targets: Record<string, string> = {
 'Arrays & Hashing': 'arrays', 'Two Pointers': 'two-pointers', 'Sliding Window': 'sliding-window',
 'Binary Search': 'binary-search', 'Linked List': 'linked-list', Stack: 'stacks-queues', Trees: 'binary-trees',
 Tries: 'tries', Backtracking: 'recursion', 'Heap / Priority Queue': 'heaps', Graphs: 'graphs',
 'Advanced Graphs': 'advanced-graphs', '1-D Dynamic Programming': 'dp', '2-D Dynamic Programming': 'dp',
 Greedy: 'greedy', Intervals: 'intervals', 'Bit Manipulation': 'bits', 'Math & Geometry': 'maths',
}
const overrides: Record<string, string> = {
 'contains-duplicate': 'hashing', 'group-anagrams': 'hashing', 'design-hashset': 'hashing', 'design-hashmap': 'hashing',
 'sort-an-array': 'sorting', 'encode-and-decode-strings': 'strings', 'design-circular-queue': 'stacks-queues',
 'car-pooling': 'intervals', 'reverse-integer': 'maths', 'insert-greatest-common-divisors-in-linked-list': 'linked-list',
}
const practiceLabels: Record<string, string> = {
 arrays: 'Prefix sums & array transformations', hashing: 'Maps, sets & grouping', sorting: 'Sorting practice',
 strings: 'Encoding & string construction', 'two-pointers': 'Two-pointer practice', 'sliding-window': 'Window boundaries',
 'binary-search': 'Search-driven problem solving', 'linked-list': 'Rewiring & list design',
 'stacks-queues': 'Parsing & stack design', 'binary-trees': 'Tree transformations & structural patterns',
 tries: 'Word dictionaries & search', recursion: 'Enumeration & constraint search', heaps: 'Priority-driven scheduling',
 graphs: 'Connectivity & traversal practice', 'advanced-graphs': 'Weighted paths, spanning trees & ordering',
 greedy: 'Local choices & reachability', intervals: 'Merging, scheduling & sweeps',
 bits: 'Binary arithmetic & bit masks', maths: 'Numbers, matrices & geometry',
}

for (const item of additions) {
 const slug = item.id.slice('nc250-'.length)
 const target = overrides[slug] || targets[item.referenceCategory]
 const topic = topics.get(target)
 if (!topic) throw new Error(`Unmapped added question: ${item.title}`)
 const groupId = `${target}-extra-${item.referenceCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
 let practice = topic.groups.find(group => group.id === groupId)
 if (!practice) {
  const label = target === 'dp' ? (item.referenceCategory === '1-D Dynamic Programming' ? 'Sequence & state-transition practice' : 'Grid & multi-state practice') : practiceLabels[target]
  if (!label) throw new Error(`Missing practice group label: ${target}`)
  practice = { id: groupId, label, items: [] }
  topic.groups.push(practice)
 }
 practice.items.push(item)
}

const learningOrder = [
 ['beginner', 'Foundations'], ['arrays', 'Arrays'], ['strings', 'Strings'], ['hashing', 'Hashing'],
 ['sorting', 'Sorting'], ['two-pointers', 'Two Pointers'], ['sliding-window', 'Sliding Window'],
 ['linked-list', 'Linked Lists'], ['stacks-queues', 'Stacks & Queues'], ['binary-search', 'Binary Search'],
 ['recursion', 'Recursion & Backtracking'], ['binary-trees', 'Binary Trees'], ['bst', 'Binary Search Trees'],
 ['heaps', 'Heaps & Priority Queues'], ['intervals', 'Intervals'], ['greedy', 'Greedy Algorithms'],
 ['graphs', 'Graphs'], ['advanced-graphs', 'Advanced Graphs'], ['dp', 'Dynamic Programming'],
 ['tries', 'Tries'], ['bits', 'Bit Manipulation'], ['maths', 'Maths & Geometry'], ['advanced-strings', 'Advanced String Algorithms'],
]

export const curriculum = learningOrder.map(([id, title]) => {
 const topic = topics.get(id)
 if (!topic) throw new Error(`Missing curriculum topic: ${id}`)
 return { ...topic, title }
})

export function isAzSheetTopic(topic: { id: string }): boolean {
 return topic.id !== 'maths'
}
