import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeView} from '../src/view.mjs'
import {
  actions,api,categories,compose,creativeUrl,defaultByline,delivery,detailUrl,getPost,home,
  listComments,listPosts,materials,parsePost,parseReply,protocol,root,summarize,target,
} from '../src/commission-core.mjs'

const user={type:'User',login:'Maker',id:99}
const task={domain:'general',kind:'软件工具',title:'整理书单',brief:'校对书目\n\n保留署名',material:materials[0],byline:''}
const art={...task,domain:'creative',kind:'配音',title:'试读',material:materials[1],byline:'月亮'}
function post(data,number=4) {
  const draft=compose(data)
  return {title:draft.heading,body:draft.body.replaceAll('\n','\r\n'),number,user,
    state:'open',locked:false,comments:1,created_at:'2026-12-19T00:00:00Z'}
}

test('两种委托用同一原帖，普通作品集投稿、错误类型、机器人和 PR 不会混入',()=>{
  for (const example of [task,art]) {
    const row=post(example)
    const draft=compose(example)
    const link=new URL(draft.url)
    assert.equal(link.origin+link.pathname,root+'/new')
    assert.equal(link.searchParams.get('body'),draft.body)
    assert.equal(link.searchParams.get('title'),draft.heading)
    assert.deepEqual(parsePost(row),{...example,byline:example.byline||defaultByline,number:4,creator:user.login,
      state:'open',locked:false,comments:1,date:'2026-12-19'})
    for (const change of [{user:null},{user:{...user,type:'Bot'}},{pull_request:{}},{number:-1},{title:'提交作品集'},
      {state:'pending'},{body:'[接单]'},{body:row.body.replace('自愿无偿','收费')},{body:row.body.replace(example.kind,'未知类型')},
      {title:post(example===art?task:art).title},{comments:-1}]) assert.equal(parsePost({...row,...change}),undefined)
  }
  assert.equal(protocol.repository,'TheMaJunjian/portfolio-gallery')
  assert.equal(detailUrl(4),home+'?issue=4')
  assert.match(creativeUrl(4),/starpage-post\/\?view=commissions&issue=4$/)
  for(const {title,body,domain} of protocol.examplesOnly) assert.equal(parsePost({...post(art),title,body}).domain,domain)
  for(const [domain,types] of Object.entries(categories))
    for(const kind of types) assert.equal(parsePost(post({...task,domain,kind})).kind,kind)
  for(const change of [{domain:'all'},{kind:'漫画'},{byline:'@reader'},{title:'\u202Eabc'},{brief:' '},{brief:'文'.repeat(1201)}])
    assert.throws(()=>compose({...task,...change}))
  const long=compose({...art,brief:'文'.repeat(1200)})
  assert.equal(long.paste,true)
  assert.equal(new URL(long.url).searchParams.has('body'),false)
})

test('按账号核对多人接单、改名、退出、重复交付及同一成果的多位贡献者',()=>{
  const a={...user,id:1,login:'Alice'},b={...user,id:2,login:'Bob'}
  const rec=(id,body,who=user)=>parseReply({id,body,user:who})
  const out=delivery('https://example.org/works/1')
  const history=[rec(1,actions.join,a),rec(2,actions.join,b),rec(3,actions.join),
    rec(4,actions.leave,{...a,login:'Renamed'}),rec(5,out,b),rec(6,out,b)]
  assert.deepEqual(summarize([...history].reverse()),{joined:[history[2]],sent:[history[5]]})
  const sent=rec(7,out)
  assert.deepEqual(summarize([...history,sent,rec(8,actions.leave),rec(9,actions.join,a)]).sent,[history[5],sent])
  assert.equal(rec(10,actions.join+' hello'),undefined)
  assert.equal(rec(11,actions.join,{...a,type:'Bot'}),undefined)
  assert.equal(rec(12,out+'\nextra'),undefined)
})

test('交付独立链接或星页单部清单，过滤明显的非公开地址、访问凭据及阅读位置',()=>{
  const work='https://github.com/Someone/Stories/blob/main/season-1/video.json'
  const item=target(work)
  assert.equal(item.format,'video')
  for (const address of [item.reader,item.reader.replace('/?','?'),item.reader.replace('/?','/index.html?')])
    assert.equal(delivery(address+'&ch=2&t=42#private'),actions.deliver+' '+work)
  assert.deepEqual(target('https://example.org/result'),{url:'https://example.org/result'})
  for(const url of ['http://example.org','javascript:alert(1)','https://user:pw@example.org/a','https://127.0.0.1',
    'https://localhost/','https://[::1]','https://example.org/a?access_token=abc','https://example.org/#secret=1',
    'https://example.org/?%74oken=x','https://example.org/#/share?%61pi_key=secret',
    'https://example.org/?AWSAccessKeyId=private',item.reader+'&repo=Other/Work','https://example.org/\\evil',root+'/3',home+'?issue=1',
    'https://themajunjian.github.io/starpage-post/?sample=ferry',work+'?raw=1',work.replace('/blob/','/tree/')])
    assert.throws(()=>delivery(url),url)
})

test('匿名只读，始终使用固定地址，分类为空仍可翻页，限流和错误明确报出',async t=>{
  const log=[]
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    log.push(url)
    assert.ok(url.startsWith(api))
    assert.equal(opts.method,'GET')
    assert.equal(opts.credentials,'omit')
    assert.equal(opts.redirect,'error')
    assert.equal(opts.referrerPolicy,'no-referrer')
    assert.equal(opts.headers.Authorization,undefined)
    if(url.endsWith('/4'))return Response.json(post(task))
    if(url.endsWith('/5'))return Response.json(post(art,5))
    if(url.endsWith('/6'))return Response.json(post(task))
    if(url.endsWith('/7'))return new Response(null,{status:429})
    if(url.includes('/comments?')) return Response.json([{id:2,user,body:actions.join},{id:3,user,body:'hi'}])
    if(url.endsWith('page=2'))return Response.json([post(art,5)])
    return Response.json([post(task),{...post(art,5),pull_request:{}}],{headers:{Link:'<https://example.org/external>; rel="next"'}})
  })
  const p=await listPosts('open',1,undefined,'creative')
  assert.deepEqual(p,{items:[],page:1,next:2})
  assert.deepEqual((await listPosts('open',p.next,undefined,'creative')).items,[await getPost(5)])
  assert.deepEqual((await listPosts()).items,[await getPost(4)])
  assert.equal((await listComments(4)).items.length,1)
  await assert.rejects(getPost(6),/格式/)
  await assert.rejects(getPost(7),/限制/)
  const length=log.length
  for (const f of [()=>getPost(0),()=>listPosts('closed',0),()=>listPosts('bad'),()=>listPosts('open',1,undefined,'x'),()=>listComments(7,1e6)]) await assert.rejects(f())
  assert.equal(log.length,length)
  assert.equal(log[0],protocol.live.list)
})

test('仅广场导航进入委托，独立主页仍只展示作者作品',()=>{
  const author={name:'One',id:'one',bio:'Hello',featured:'tool'}
  const projects=[{title:'Tool',id:'tool',kind:'tool',summary:'Hi',action:'Visit',url:'https://example.org'}]
  const view=(mode,lang)=>makeView({name:'作品广场',nameEn:'Gallery',mode,portfolios:[{author,projects}]},
    {lang,kind:'all',q:'',saved:[],page:'home'}).main()
  for(const lang of ['zh','en']) {
    assert.ok(view('gallery',lang).includes('./commissions/?lang='+lang))
    assert.doesNotMatch(view('personal',lang),/commissions\/|requests-tab/)
  }
})
