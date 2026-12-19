import {test} from 'node:test'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {cleanPortfolio,cleanSource} from '../src/check.mjs'
import {makeView} from '../src/view.mjs'
import {readFile, writeFile, mkdir, mkdtemp, cp, rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
const root=fileURLToPath(new URL('../',import.meta.url))
const minimal=()=>({version:1,author:{id:'sample',name:'示例',bio:'试读'},projects:[{id:'book',title:'绘本',kind:'read',summary:'在线试读',url:'https://example.org/book',action:'阅读'}]})
const state={lang:'zh',saved:[],page:'home',q:'',kind:'all'}

test('示例和收录名录均可读',async()=>{
 const m=cleanPortfolio(minimal())
 assert.equal(m.author.featured,'book')
 const reg=JSON.parse(await readFile(join(root,'registry.json'),'utf8'))
 for(const s of reg.sources) if(s.github) assert.ok(cleanSource(s).github)
})
test('不收录未声明字段或格式错误的链接',()=>{
 const m=minimal();m.author.notes='internal';m.projects[0].draft='private'
 assert.ok(!JSON.stringify(cleanPortfolio(m)).includes('internal'))
 assert.ok(!JSON.stringify(cleanPortfolio(m)).includes('private'))
 for(const bad of ['http://example.org','broken','https://user:pw@example.org','https://localhost/']){
   m.projects[0].url=bad
   assert.throws(()=>cleanPortfolio(m))
 }
})
test('拒绝重复项目、失效引用、无效封面与不明来源',()=>{
 for(const mutate of [m=>m.projects.push(m.projects[0]),m=>m.author.featured='missing',m=>m.projects[0].related=['other'],m=>m.projects[0].cover='other/p.png']){
  const m=minimal();mutate(m);assert.throws(()=>cleanPortfolio(m))
 }
 assert.throws(()=>cleanSource({github:'invalid name'}))
 assert.throws(()=>cleanSource({github:'someone/project',path:'other.json'}))
 assert.deepEqual(cleanSource({github:'someone/site'}),{github:'someone/site',path:'portfolio.json',ref:'main'})
})
test('本地搜索、切换分类、详情和作者归属',()=>{
 const m=cleanPortfolio(minimal())
 const s={...state}
 const ui=makeView({mode:'gallery',name:'目录',portfolios:[m]},s)
 assert.equal(ui.selection().length,1)
 assert.match(ui.detail(ui.find('sample/book')),/绘本/)
 s.kind='tool';assert.equal(ui.filtered(ui.selection()).length,0)
 s.kind='all';s.q='示例';assert.equal(ui.filtered(ui.selection()).length,1)
 s.q='xx';assert.equal(ui.filtered(ui.selection()).length,0)
})
test('正文保留作者原文，特殊字符显示为文字',()=>{
 const m=minimal();m.author.name='A & B <独立制作>';m.projects[0].title='今日的 <书> & 音乐'
 const html=makeView({mode:'personal',portfolios:[cleanPortfolio(m)]},state).main()
 assert.ok(html.includes('A &amp; B &lt;独立制作&gt;'))
 assert.ok(html.includes('今日的 &lt;书&gt; &amp; 音乐'))
})
test('用本地模拟响应验证第二个 GitHub 来源、更新、重名和同步失败保留上次页面',async t=>{
 const base=await mkdtemp(join(tmpdir(),'portfolio-build-'))
 t.after(()=>rm(base,{recursive:true,force:true}))
 await cp(join(root,'src'),join(base,'src'),{recursive:true})
 await cp(join(root,'build.mjs'),join(base,'build.mjs'))
 await mkdir(join(base,'author'));await writeFile(join(base,'preview.jpg'),'test')
 const local=minimal()
 const remote=minimal();remote.author.id='second';remote.author.name='测试乙';remote.projects[0].cover='media/photo.png'
 const reg={sources:[{local:'author/portfolio.json'},{github:'second/test',ref:'main',path:'portfolio.json'}]}
 const save=async(f,o)=>writeFile(join(base,f),JSON.stringify(o))
 await save('author/portfolio.json',local)
 await save('registry.json',reg)
 await save('fixture.json',remote)
 await writeFile(join(base,'mock.mjs'),`import {readFileSync} from 'node:fs'
 globalThis.fetch=async (url,opts)=>{
  if(opts?.credentials!=='omit'||opts?.redirect!=='error')throw Error('unexpected fetch options')
  if(url==='https://raw.githubusercontent.com/second/test/main/portfolio.json')return new Response(readFileSync('fixture.json'))
  if(url==='https://raw.githubusercontent.com/second/test/main/media/photo.png')return new Response(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64'))
  throw Error('unexpected source')
 }`)
 const run=()=>spawnSync(process.execPath,['--import','./mock.mjs','build.mjs','gallery'],{cwd:base,encoding:'utf8'})
 const result=run()
 assert.equal(result.status,0,result.stderr)
 const output=()=>readFile(join(base,'dist/index.html'),'utf8')
 const board=file=>readFile(join(base,'dist','commissions',file),'utf8')
 const contract=JSON.parse(await board('commissions.json'))
 const sha=text=>createHash('sha256').update(text).digest('hex')
 assert.equal(sha(await board('commission-core.js')),contract.coreSha256)
 assert.equal(sha(await board('list-commissions.mjs')),contract.tool.sha256)
 assert.ok((await board('list-commissions.mjs.sha256')).startsWith(contract.tool.sha256+'  '))
 assert.ok((await board('ai.txt')).includes(contract.repository))
 assert.match(await board('hall.js'),/from '\.\/commission-core\.js'/)
 assert.match(await board('index.html'),/connect-src https:\/\/api\.github\.com;/)
 const tool=spawnSync(process.execPath,['dist/commissions/list-commissions.mjs','--help'],{cwd:base,encoding:'utf8'})
 assert.equal(tool.status,0,tool.stderr)
 assert.match(tool.stdout,/general\|creative/)
 assert.match(await output(),/测试乙/)
 assert.match(await output(),/data:image\/png;base64/)
 const embedded=JSON.parse((await output()).match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1])
 for (const entry of embedded.portfolios) assert.deepEqual(cleanPortfolio(entry),cleanPortfolio(entry.author.id==='second'?remote:local))
 remote.projects[0].title='更新后的作品';await save('fixture.json',remote)
 assert.equal(run().status,0)
 const last=await output()
 assert.match(last,/更新后的作品/)
 reg.sources.push({local:'author/portfolio.json'});await save('registry.json',reg)
 assert.notEqual(run().status,0);assert.equal(await output(),last)
 reg.sources.pop();await save('registry.json',reg)
 remote.author.id='mismatch';await save('fixture.json',remote)
 assert.notEqual(run().status,0);assert.equal(await output(),last)
})
