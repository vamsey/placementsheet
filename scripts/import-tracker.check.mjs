import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractTracker } from './import-tracker.mjs'

const fixture = `<title>Example tracker</title><script>
const PLAN = [{phase:"Foundations",n:1,title:"Arrays",load:"Example",days:[
{d:"Day 1",items:["Pair sum ⭐⭐|lc|Two Sum","Frequency|gfg|frequency of elements","Revise arrays"]}]}];
throw new Error("Never execute source code");
</script>`

test('extracts the complete hierarchy, source labels, priority and honest link kinds without executing scripts', () => {
 const data = extractTracker(fixture)
 assert.equal(data.sections[0].groups[0].items.length, 3)
 assert.equal(data.sections[0].groups[0].label, 'Day 1')
 const [lc, gfg, task] = data.sections[0].groups[0].items
 assert.equal(lc.title, 'Pair sum')
 assert.equal(lc.importance, 2)
 assert.equal(lc.link.url, 'https://leetcode.com/problems/two-sum/')
 assert.equal(lc.link.kind, 'generated')
 assert.equal(gfg.link.kind, 'search')
 assert.equal(new URL(gfg.link.url).searchParams.get('q'), '\\frequency of elements practice site:geeksforgeeks.org')
 assert.equal(task.kind, 'study-task')
 assert.equal(task.link, null)
})

test('retains repeated destinations as separate learning entries with distinct source IDs', () => {
 const data = extractTracker(`<script>const PLAN=[{phase:"Trees",n:12,title:"Traversals",load:"",days:[{d:"Day 1",items:["Recursive|lc|Binary Tree Inorder Traversal","Iterative|lc|Binary Tree Inorder Traversal"]}]}];</script>`)
 const [first, second] = data.sections[0].groups[0].items
 assert.equal(first.link.url, second.link.url)
 assert.notEqual(first.id, second.id)
})

test('rejects executable expressions rather than evaluating a supplied document', () => {
 assert.throws(() => extractTracker('<script>const PLAN = globalThis.steal();</script>'), /literal/i)
})

test('rejects unsupported providers and malformed source structures', () => {
 assert.throws(() => extractTracker('<script>const PLAN=[{phase:"A",n:1,title:"B",load:"",days:[{d:"C",items:["Question|evil"]}]}];</script>'), /provider/i)
 assert.throws(() => extractTracker('<script>const PLAN=[{phase:"A",n:1,title:"B",days:[]}];</script>'), /section/i)
})
