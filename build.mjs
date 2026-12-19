import {readFile, writeFile, mkdir, realpath} from 'node:fs/promises'
import {dirname, extname, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {protocol} from './src/commission-core.mjs'
import {cleanPortfolio, cleanSource} from './src/check.mjs'
import {makeView} from './src/view.mjs'

const root=dirname(fileURLToPath(import.meta.url))
const read=f=>readFile(resolve(root,f),'utf8')
const parse=s=>JSON.parse(s.replace(/^\uFEFF/,''))
const css=await read('src/style.css'), client=await read('src/app.js')
const extMap={'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp'}
const binLimit=3*1024*1024
const kb=1024
const room=300*kb
const cache=new Map()
async function load(source){
  const local=typeof source?.local==='string'
  let get,site
  if (local) {
    if(!/^(?:[\w-]+\/){0,6}portfolio\.json$/.test(source.local)) throw Error('清单路径有误')
    const dir=await realpath(resolve(root,dirname(source.local)))
    if (!(dir+sep).startsWith(await realpath(root)+sep)) throw Error('请把本地清单放在本项目内')
    get=async (name,limit)=>{
      const target=await realpath(resolve(dir,name))
      if (!target.startsWith(dir+sep)) throw Error('文件不在作者目录')
      const buf=await readFile(target)
      if(buf.length>limit)throw Error('文件过大 '+name)
      return buf
    }
    site=dir
  } else {
    const {github,ref,path}=cleanSource(source)
    site='https://raw.githubusercontent.com/'+github+'/'+ref+'/'+path.slice(0,-'portfolio.json'.length)
    get=async (name,limit)=>{
      const url=site+name
      const response=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(20000)})
      if (!response.ok) throw Error(String(response.status)+' 无法读取 '+url)
      if (Number(response.headers.get('content-length'))>limit) throw Error('文件过大 '+url)
      const chunks=[];let size=0
      for await (const part of response.body) {
        if ((size+=part.length)>limit) throw Error('文件过大 '+name)
        chunks.push(part)
      }
      return Buffer.concat(chunks)
    }
  }
  if (cache.has(site)) return cache.get(site)
  const m=cleanPortfolio(parse((await get('portfolio.json',room)).toString('utf8')))
  if (!local&&m.author.id!==source.github.split('/')[0].toLowerCase()) throw Error('远程作者 id 需与仓库所有者的小写名一致')
  const images=new Map()
  for(const p of m.projects){
    for (const path of [p.cover,...p.extraCovers].filter(Boolean)){
      if(images.has(path)) continue
      const bytes=await get(path,binLimit)
      const type=extMap[extname(path).toLowerCase()]
      const valid=type==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:
        type==='webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':
        bytes.toString('hex',0,8)==='89504e470d0a1a0a'
      if(!valid)throw Error('图片内容与文件类型不匹配 '+path)
      images.set(path,'data:image/'+type+';base64,'+bytes.toString('base64'))
    }
  }
  const bundle={m,images}
  cache.set(site,bundle)
  return bundle
}
function makePage(bundles,settings){
  const seen=new Set()
  const rules=[]
  const portfolios=bundles.map(({m,images})=>{
    if (seen.has(m.author.id)) throw Error('作者重复 '+m.author.id)
    seen.add(m.author.id)
    const names=new Map()
    for(const [path,data] of images) {
      const key='cover'+rules.length
      names.set(path,key)
      rules.push('.'+key+'{background-image:url("'+data+'")}')
    }
    return {version:m.version,author:m.author,projects:m.projects.map(p=>({...p,coverKey:names.get(p.cover)||'',bookKeys:p.extraCovers.map(k=>names.get(k)||'')}))}
  })
  const data={...settings,portfolios}
  const state={lang:'zh',q:'',kind:'all',saved:[],page:'home'}
  const v=makeView(data,state)
  const isGallery=data.mode==='gallery'
  const title=isGallery?data.name+' · 独立创作者的作品集':portfolios[0].author.name+' · 个人作品集'
  const description=isGallery?'按作者或用途，发现可以阅读、体验和使用的独立作品。':portfolios[0].author.bio
  const json=JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  const js=[cleanPortfolio.toString(),cleanSource.toString(),makeView.toString(),client].join('\n')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#f8f9fc">
<title>${v.esc(title)}</title>
<meta name="description" content="${v.esc(description)}">
<meta property="og:title" content="${v.esc(title)}">
<meta property="og:description" content="${v.esc(description)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
${settings.home?'<link rel="canonical" href="'+v.esc(settings.home)+'"><meta property="og:url" content="'+v.esc(settings.home)+'">':''}
${settings.home&&settings.share?'<meta property="og:image" content="'+v.esc(new URL(settings.share,settings.home).href)+'">':''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 34'%3E%3Crect width='34' height='34' rx='7' fill='%233d4ace'/%3E%3Cpath d='M17 3Q17 16 31 17Q17 18 17 31Q17 18 3 17Q17 16 17 3' fill='white'/%3E%3C/svg%3E">
<style id="theme">${css}</style><style id="covers">${rules.join('\n')}</style>
</head>
<body class="${data.mode}">
<div id="site">${v.main()}</div>
<dialog id="panel" aria-labelledby="dialogTitle"><button type="button" class="close" aria-label="关闭" data-close>${v.icon('close',20)}</button><div id="contents"></div></dialog>
<div class="toast" role="status" aria-live="polite" hidden></div>
<script type="application/json" id="data">${json}</script>
<script id="runtime">${js}</script>
</body></html>`
}
const registry=parse(await read('registry.json'))
if(!Array.isArray(registry.sources)||!registry.sources.length)throw Error('名录中至少需要一份作品集')
const requested=registry.submissionUrl||''
if (requested && !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/(?:issues|discussions)(?:\/new)?$/.test(requested)) throw Error('投稿地址应指向 GitHub Issues 或 Discussions')
const bundles=[]
for(const source of registry.sources)bundles.push(await load(source))
const html=makePage(bundles,{mode:'gallery',name:registry.name||'作品广场',nameEn:registry.nameEn||'Open Portfolios',submissionUrl:requested,home:registry.home,liveOwner:registry.liveOwner,share:'preview.jpg'})
const dist=resolve(root,'dist')
await mkdir(dist,{recursive:true})
await writeFile(resolve(dist,'preview.jpg'),await readFile(resolve(root,'preview.jpg')))
await writeFile(resolve(dist,'index.html'),html)
console.log(bundles.length+' portfolios, '+bundles.reduce((sum,b)=>sum+b.m.projects.length,0)+' projects')

// Publish the request board separately. Browsing portfolios never loads GitHub Issues.
const requests=resolve(dist,'commissions')
await mkdir(requests,{recursive:true})
const core=await read('src/commission-core.mjs')
const cli=core+'\n'+await read('src/commissions/list.mjs')
const checksum=text=>createHash('sha256').update(text).digest('hex')
const contract={
  ...protocol,coreSha256:checksum(core),
  tool:{url:protocol.home+'list-commissions.mjs',sha256:checksum(cli),node:20},
}
for (const file of ['index.html','hall.js','hall.css','mark.svg','ai.txt']) {
  await writeFile(resolve(requests,file),await read('src/commissions/'+file))
}
await writeFile(resolve(requests,'commission-core.js'),core)
await writeFile(resolve(requests,'commissions.json'),JSON.stringify(contract,null,2)+'\n')
await writeFile(resolve(requests,'list-commissions.mjs'),cli)
await writeFile(resolve(requests,'list-commissions.mjs.sha256'),contract.tool.sha256+'  list-commissions.mjs\n')
