import fs from 'node:fs'
const tracker=JSON.parse(fs.readFileSync('src/features/sheet/tracker.json'))
const additions=JSON.parse(fs.readFileSync('src/features/sheet/neetcode-additions.json'))
const lc=JSON.parse(fs.readFileSync('data/leetcode-difficulty-source.json')).stat_status_pairs
const gfg=JSON.parse(fs.readFileSync('data/gfg-difficulty-catalog.json')).problems
const pairs=fs.readFileSync('data/gfg-difficulty-matches.txt','utf8').trim().split(/\r?\n/).map(x=>x.split('|'))
const gfgMatches=new Map(pairs)
const bySlug=new Map(lc.map(x=>[x.stat.question__title_slug,x]))
const gfgBySlug=new Map(gfg.map(x=>[x.slug,x]))
const items=[...tracker.sections.flatMap(s=>s.groups.flatMap(g=>g.items.filter(x=>x.kind==='practice'))),...additions]
const ratings={}
const estimates=JSON.parse(fs.readFileSync('data/difficulty-estimates.json'))
for(const item of items){
 const slug=item.provider==='lc'?item.link?.url?.match(/\/problems\/([^/?]+)/)?.[1]:null
 const official=bySlug.get(slug)
 if(official){ratings[item.id]={difficulty:['Easy','Medium','Hard'][official.difficulty.level-1],source:'LeetCode',sourceDifficulty:['Easy','Medium','Hard'][official.difficulty.level-1],url:item.link.url};continue}
 const gslug=gfgMatches.get(item.id)
 if(gslug){const p=gfgBySlug.get(gslug);if(!p)throw Error('Missing reviewed GFG slug '+gslug);ratings[item.id]={difficulty:['Basic','School'].includes(p.difficulty)?'Easy':p.difficulty,source:'GeeksforGeeks',sourceDifficulty:p.difficulty,url:p.url};continue}
 const estimate=estimates[item.id]
 if(!estimate)throw Error('Unreviewed difficulty: '+item.id+' '+item.title)
 ratings[item.id]={difficulty:estimate[0],source:'Estimated',rationale:estimate[1]} 
}
fs.writeFileSync('data/problem-difficulties.json',JSON.stringify({checkedOn:'2026-10-22',normalization:'GeeksforGeeks Basic and School map to Easy on the three-level sheet scale.',ratings},null,2));console.log('Difficulty coverage:',Object.keys(ratings).length,'of',items.length,'Estimated:',Object.values(ratings).filter(x=>x.source==='Estimated').length)
