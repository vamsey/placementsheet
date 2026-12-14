import {parseCsv} from './import-company-mappings.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true},appType:'custom',configFile:false})
const {curriculum}=await vite.ssrLoadModule('/src/features/sheet/curriculum.ts')
await vite.close()
const items=curriculum.flatMap(t=>t.groups.flatMap(g=>g.items))
const slug=url=>url?.match(/^https:\/\/(?:www\.)?leetcode\.com\/problems\/([a-z0-9-]+)(?:[/?#]|$)/)?.[1]
const bySlug=new Map(items.filter(i=>slug(i.link?.url)).map(i=>[slug(i.link.url),i.id]))
const existing=JSON.parse(read('server/catalogs.json'))
const out={},counts={}
for(const company of ['tcs','infosys','wipro','accenture','cognizant','amazon','microsoft','flipkart','razorpay','zomato']){
 const prev=existing[company]??[]
 const base=prev.base??prev
 const ids=new Map(bySlug)
 for(const id of base){
  const item=items.find(i=>i.id===id)
  const key=slug(item?.link?.url)
  if(key)ids.set(key,id)
 }
 const rows=new Map()
 const periods=['30d','3m','6m','older','all']
 for(const n of [5,1,2,3,4]){
  const csv=parseCsv(read(process.argv[2]+'/'+company+n+'.csv','utf8'))
  for(const [level,title,f,,url,tags] of csv.slice(1)){
   const key=slug(url)
   if(!key||!['EASY','MEDIUM','HARD'].includes(level)||!f||!Number.isFinite(+f))throw Error(JSON.stringify({company,level,title,url,f}))
   const row=rows.get(key)??{id:ids.get(key)??'lc-'+key,slug:key,title,difficulty:level[0]+level.slice(1).toLowerCase(),topics:tags?.split(',').map(t=>t.trim()).filter(Boolean)??[],scores:{}}
   row.scores[periods[n-1]]=+f
   rows.set(key,row)
  }
 }
 const all=[...rows.values()]
 if(new Set(all.map(i=>i.id)).size!==all.length)throw Error('ID collision')
 const extra=all.filter(i=>!base.includes(i.id)).length
 counts[company]={total:base.length+extra,base:base.length}
 out[company]={base,rows:all}
 console.log(company,base.length,counts[company].total,periods.map(p=>all.filter(i=>p in i.scores).length),all.length)
}
write('server/catalogs.json',JSON.stringify(out))
write('src/data/companyCounts.json',JSON.stringify(counts,null,2)+'\n')
