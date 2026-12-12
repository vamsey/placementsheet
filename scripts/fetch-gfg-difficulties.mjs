import {writeFile} from 'node:fs/promises'
const base='https://practiceapi.geeksforgeeks.org/api/vr/problems/?pageMode=explore&page='
const first=await(await fetch(base+1)).json();let rows=[...first.results];let next=2;const pages=Math.ceil(first.total/first.count)
await Promise.all(Array.from({length:4},async()=>{while(next<=pages){const page=next++;const r=await fetch(base+page,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('GFG '+r.status);const d=await r.json();rows.push(...d.results)}}))
const unique=[...new Map(rows.map(x=>[x.slug,x])).values()].map(x=>({title:x.problem_name,slug:x.slug,difficulty:x.difficulty,url:x.problem_url}))
await writeFile('data/gfg-difficulty-catalog.json',JSON.stringify({source:'https://www.geeksforgeeks.org/explore',retrievedOn:'2026-10-22',problems:unique},null,2));console.log('Retrieved',unique.length,'public GFG problem ratings')
