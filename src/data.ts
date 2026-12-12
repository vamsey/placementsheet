export type Difficulty = 'Easy' | 'Medium'
export type Outcome = 'independent' | 'hints' | 'retry'
export type Question = { id:string; title:string; topic:string; pattern:string; difficulty:Difficulty; minutes:number; routes:string[]; prompt:string }
// Original sample exercises. Route assignments are illustrative design metadata,
// not statements about any company's interview questions.
export const questions: Question[] = [
 {id:'pair-sum',title:'Pair sum',topic:'Arrays',pattern:'Hashing',difficulty:'Easy',minutes:8,routes:['Google','Amazon'],prompt:'Given a list of integers and a target, describe how you would find two distinct positions whose values add to the target. What would change if the list were sorted?'},
 {id:'unique-window',title:'Longest unique window',topic:'Strings',pattern:'Sliding window',difficulty:'Medium',minutes:15,routes:['Google','Meta'],prompt:'For a sequence of characters, find the length of the longest contiguous section containing no repeated character. Explain when the left edge of your window moves.'},
 {id:'rotated-search',title:'Search a rotated array',topic:'Binary search',pattern:'Binary search',difficulty:'Medium',minutes:15,routes:['Amazon','Microsoft'],prompt:'A strictly increasing array has been rotated. Explain how you would find a target while repeatedly discarding part of the search range.'},
 {id:'merge-ranges',title:'Merge overlapping ranges',topic:'Arrays',pattern:'Sorting',difficulty:'Medium',minutes:15,routes:['Google','Microsoft'],prompt:'You have inclusive numeric ranges. Return disjoint ranges covering the same values. Explain the ordering you choose before merging.'},
 {id:'reverse-chain',title:'Reverse a linked chain',topic:'Linked lists',pattern:'Pointers',difficulty:'Easy',minutes:10,routes:['Amazon','Microsoft'],prompt:'Reverse a singly linked chain without creating a new chain. Describe the pointers you keep and the order in which you change them.'},
 {id:'balanced-brackets',title:'Balanced brackets',topic:'Stacks',pattern:'Stack',difficulty:'Easy',minutes:10,routes:['Meta','Microsoft'],prompt:'Decide whether a sequence of round, square and curly brackets is correctly nested. Explain why counting opening and closing symbols is not enough.'},
 {id:'tree-levels',title:'Read a tree by level',topic:'Trees',pattern:'Breadth-first search',difficulty:'Medium',minutes:18,routes:['Google','Meta'],prompt:'Group the values of a binary tree by their distance from its root. Explain how you separate one level from the next.'},
 {id:'island-groups',title:'Count connected islands',topic:'Graphs',pattern:'Depth-first search',difficulty:'Medium',minutes:20,routes:['Amazon','Meta'],prompt:'In a rectangular grid of land and water, count groups of land joined horizontally or vertically. Explain how you avoid counting a cell twice.'},
]
export const companies = ['Google','Amazon','Microsoft','Meta'] as const
export const topics = [...new Set(questions.map(q=>q.topic))]
export const reviewRules: Record<Outcome,{label:string;days:number;explanation:string}> = {
 independent:{label:'Solved independently',days:7,explanation:'You solved it without help. Try recalling the approach in about seven days.'},
 hints:{label:'Solved with hints',days:3,explanation:'A hint helped. Revisit the pattern in about three days.'},
 retry:{label:'Could not solve',days:1,explanation:'Come back tomorrow with a fresh attempt. A skipped problem is never marked solved.'},
}
