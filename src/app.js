// Standalone runtime. All visible catalog data was assembled during the build.
;(() => {
  'use strict'
  const $=s=>document.querySelector(s)
  const data=JSON.parse($('#data').textContent), gallery=data.mode==='gallery'
  const app=$('#site'), popup=$('#panel'), inside=$('#contents'), toast=$('.toast')
  const storageKey='openportfolios.v1.'+data.mode+'.'+(gallery?data.name:data.portfolios[0].author.id)
  function read(key,defaultValue) {
    try {return JSON.parse(localStorage.getItem(storageKey+key))??defaultValue} catch{return defaultValue}
  }
  function write(key,value) {
    try {localStorage.setItem(storageKey+key,JSON.stringify(value));return true} catch{return false}
  }
  let keys=new Set(data.portfolios.flatMap(m=>m.projects.map(p=>m.author.id+'/'+p.id)))
  const initial=read('.saved',[])
  const state={lang:read('.lang',document.documentElement.lang)==='en'?'en':'zh',kind:'all',page:'home',authorId:'',q:'',saved:Array.isArray(initial)?initial.filter(k=>keys.has(k)):[],preview:''}
  let ui=makeView(data,state), timer, previous='', backFocus, modalKey=''
  const t=(a,b)=>ui.t(a,b)
  const hash=()=>location.hash.slice(1)
  function notify(message){
    clearTimeout(timer)
    const target=popup.open?popup:document.body
    target.append(toast);toast.textContent=message;toast.hidden=false
    timer=setTimeout(()=>toast.hidden=true,2300)
  }
  async function copy(text,button) {
    const message=t('链接已复制','Link copied')
    try {
      await navigator.clipboard.writeText(text)
      notify(message)
    } catch {
      const input=document.createElement('input')
      input.type='text';input.value=text;input.className='fallback';input.readOnly=true
      input.setAttribute('aria-label',t('复制此链接','Copy this link'))
      const container=button.closest('.copy,.inside')||app
      container.querySelector('.fallback')?.remove()
      container.append(input)
      input.focus();input.select()
      let ok=false
      try{ok=document.execCommand('copy')}catch{}
      if(ok){input.remove();button.focus({preventScroll:true});notify(message)}
      else notify(t('请复制选中的网址','Copy the selected URL'))
    }
  }
  function draw(){
    ui=makeView(data,state)
    document.documentElement.lang=state.lang==='zh'?'zh-CN':'en'
    const suffix=state.page==='author'?data.portfolios.find(x=>x.author.id===state.authorId)?.author.name:state.page==='saved'?t('收藏','Saved'):''
    const base=gallery?ui.tr(data,'name'):data.portfolios[0].author.name
    document.title=(suffix?suffix+' · ':'')+base+' · '+(gallery?t('独立创作者的作品集','Independent creators'):t('个人作品集','Portfolio'))
    app.innerHTML=ui.main()
    $('[data-close]').setAttribute('aria-label',t('关闭','Close'))
  }
  function refreshGrid(){
    const items=ui.selection()
    if(!items.length||!$('#results')){draw();return}
    $('#results').innerHTML=ui.grid(items)
    $('#count').textContent=ui.filtered(items).length
    for(const btn of document.querySelectorAll('[data-kind]'))btn.setAttribute('aria-pressed',String(btn.dataset.kind===state.kind))
    if($('.search input')&&$('.search input').value!==state.q)$('.search input').value=state.q
  }
  function closeDialog(restore=true){
    if(!popup.open) return
    popup.close()
    inside.replaceChildren()
    modalKey=''
    toast.hidden=true
    if(restore&&backFocus?.isConnected)backFocus.focus({preventScroll:true})
  }
  function dismiss(){
    history.replaceState(null,'','#'+(previous||(state.page==='author'?'author/'+state.authorId:state.page)))
    closeDialog()
  }
  function openDialog(which,contents) {
    if(!popup.open){
      backFocus=document.activeElement
      previous=state.page==='author'?'author/'+state.authorId:state.page
    }
    modalKey=which
    inside.innerHTML=contents;toast.hidden=true
    if(!popup.open)popup.showModal()
    popup.scrollTop=0
    $('[data-close]').focus({preventScroll:true})
  }
  function route(fresh=false){
    const path=hash()
    const item=path.startsWith('work/')?ui.find(path.slice(5)):null
    if(item){openDialog(path,ui.detail(item));return}
    if(gallery&&path==='join'){openDialog(path,ui.join());return}
    if(!gallery&&path==='about'){openDialog(path,ui.about());return}
    const wasOpen=popup.open
    closeDialog(false)
    const toAuthor=gallery&&path.startsWith('author/')&&data.portfolios.find(x=>x.author.id===path.slice(7))
    let page=toAuthor?'author':(gallery&&path==='saved'?'saved':'home')
    const id=toAuthor?toAuthor.author.id:''
    const change=page!==state.page||state.authorId!==id
    if(change){
      state.page=page;state.authorId=id;state.kind='all';state.q=''
      draw()
    }
    if(path==='works'||path==='main') {
      const target=document.getElementById(path)||$('#main')
      if(target)target.scrollIntoView({block:'start'})
    } else if(!fresh && (change||!wasOpen)) window.scrollTo({top:0,behavior:'instant'})
  }
  function save(k,button){
    const was=state.saved.includes(k)
    state.saved=was?state.saved.filter(x=>x!==k):[...state.saved,k]
    const persistent=write('.saved',state.saved.filter(id=>keys.has(id)))&&keys.has(k)
    if(state.page==='saved') {
      if(!ui.selection().length){state.q='';state.kind='all'}
      refreshGrid()
    }else button.setAttribute('aria-pressed',String(!was))
    if($('#favCount'))$('#favCount').textContent=state.saved.length||''
    notify(was?t('已取消收藏','Removed'):persistent?t('已收藏到此设备','Saved on this device'):t('仅本次预览有效','Saved for this preview'))
  }
  function downloadText(name, text, type) {
    const objectURL=URL.createObjectURL(new Blob([text],{type}))
    const link=document.createElement('a')
    link.href=objectURL; link.download=name
    ;(popup.open ? popup : document.body).append(link)
    link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(objectURL),10000)
  }
  function exportPreview(){
    const active=data.portfolios.find(b=>b.author.id===state.preview)
    if(!active || !gallery) return
    const book=cleanPortfolio(active)
    const solo={mode:'personal',portfolios:[book]}
    const start={lang:state.lang,kind:'all',page:'home',q:'',saved:[]}
    const view=makeView(solo,start)
    const doc=document.implementation.createHTMLDocument('')
    doc.documentElement.lang=state.lang==='en'?'en':'zh-CN'
    const head=doc.head
    head.replaceChildren()
    for(const node of document.head.querySelectorAll('meta:not([property="og:image"]):not([property="og:url"]):not([name="twitter:card"]),link[rel="icon"],#theme'))head.append(node.cloneNode(true))
    doc.title=book.author.name+' · '+t('个人作品集','Portfolio')
    head.querySelector('[property="og:title"]').content=doc.title
    for(const e of head.querySelectorAll('meta[name="description"],meta[property="og:description"]'))e.content=view.tr(book.author,'bio')
    doc.body.className='personal'
    doc.body.innerHTML=`<div id="site">${view.main()}</div><dialog id="panel" aria-labelledby="dialogTitle"><button type="button" class="close" aria-label="${t('关闭','Close')}" data-close>${view.icon('close',20)}</button><div id="contents"></div></dialog><div class="toast" role="status" aria-live="polite" hidden></div>`
    const json=doc.createElement('script')
    json.id='data';json.type='application/json'
    json.textContent=JSON.stringify(solo).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
    doc.body.append(json,$('#runtime').cloneNode(true))
    downloadText('index.html','<!doctype html>\n'+doc.documentElement.outerHTML,'text/html;charset=utf-8')
  }
  function downloadTemplate(){
    const en=state.lang==='en'
    const manifest={
      version:1,author:{id:'yourname',name:t('你的名字','Your name'),bio:t('一句话介绍你和你的作品。','Describe what you make.'),featured:'hello'},
      projects:[{id:'hello',title:t('作品名称','A project'),summary:t('谁在什么场景下可以用它做什么？','What can a visitor do here?'),kind:'tool',label:t('实用工具','Utility'),action:t('打开作品','Try it'),url:'https://example.org/',access:'web'}]
    }
    if(en)manifest.author.bioEn=manifest.author.bio
    downloadText('portfolio.json',JSON.stringify(manifest,null,2)+'\n','application/json')
  }
  document.addEventListener('click',e=>{
    const target=e.target.closest('button,a')
    if(!target) return
    if(target.matches('[data-close]')){dismiss();return}
    if(target.matches('[data-lang]')){
      state.lang=state.lang==='en'?'zh':'en'
      write('.lang',state.lang);draw();$('[data-lang]')?.focus({preventScroll:true})
    }else if(target.matches('[data-kind]')){
      state.kind=target.dataset.kind
      refreshGrid()
    }else if(target.matches('[data-reset]')){
      state.q='';state.kind='all';refreshGrid()
      ;($('.search input')||$('[data-kind]'))?.focus({preventScroll:true})
    }else if(target.matches('[data-copy]')){
      const p=ui.find(target.dataset.copy)
      if(p)copy(ui.tr(p,'url'),target)
    }else if(target.matches('[data-save]'))save(target.dataset.save,target)
    else if(target.matches('[data-template]'))downloadTemplate()
    else if(target.matches('[data-export]'))exportPreview()
    else if(target.getAttribute('href')?.startsWith('#')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
      const dest=target.getAttribute('href')
      if(dest==='#home' && state.page==='home'){
        state.kind='all';state.q='';refreshGrid()
      }
      if(dest===location.hash){e.preventDefault();route()}
    }
  })
  document.addEventListener('input',e=>{
    if(e.target.matches('.search input')){state.q=e.target.value;refreshGrid()}
  })
  popup.addEventListener('click',e=>{
    if(e.target!==popup) return
    const r=popup.getBoundingClientRect()
    if(e.clientX<r.left ||e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)dismiss()
  })
  popup.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
  window.addEventListener('hashchange',()=>route())
  popup.addEventListener('submit',e=>{
    if(e.target.id!=='request')return
    e.preventDefault()
    const raw=Object.fromEntries(new FormData(e.target))
    raw.github=raw.github.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/i,'')
    raw.ref=raw.ref.trim();raw.path=raw.path.trim()
    const output=$('#requestOutput')
    output.className=''
    try{
      const source=cleanSource(raw)
      output.innerHTML='<p class="hint"></p><textarea readonly aria-label="'+t('收录申请','Request')+'" rows="4"></textarea>'
      output.firstChild.textContent=t('申请已生成，尚未发送。复制以下内容交给维护者。','Prepared locally. Nothing was sent. Copy this entry for the maintainer.')
      const area=output.querySelector('textarea')
      area.value=JSON.stringify(source,null,2);area.focus();area.select()
      if(data.submissionUrl) {
        const formURL=new URL(data.submissionUrl)
        formURL.searchParams.set('title',t('申请收录作品集','Portfolio request')+' · '+source.github)
        formURL.searchParams.set('body',t('请审核下列公开作品集。','Please review this public portfolio.')+'\n\n'+area.value+'\n\n'+t('请在此说明你与作品的关系，以及允许展示的内容。','Please describe your connection to this work and what may be displayed.'))
        const send=document.createElement('a')
        send.href=formURL.href;send.target='_blank';send.rel='noopener noreferrer'
        send.className='button outline';send.textContent=t('带申请内容前往 GitHub','Open draft on GitHub')
        output.append(send)
      }
    }catch(err){
      output.textContent=t(err.message,'Check the repository, branch and manifest path.')
      output.className='warn'
    }
  })
  popup.addEventListener('change',async e=>{
    if(e.target.id!=='manifestInput')return
    const file=e.target.files[0]
    if(!file)return
    const status=$('#inputStatus')
    try{
      if(file.size>300*1024)throw Error('清单超过 300 KB')
      const input=await file.text()
      if(modalKey!=='join'||!status?.isConnected)return
      const book=cleanPortfolio(JSON.parse(input.replace(/^\uFEFF/,'')))
      if(data.portfolios.some(b=>b.author.id===book.author.id&&b.author.id!==state.preview)) throw Error('这个作者 id 已经收录，请使用另一个 id 预览。')
      data.portfolios=data.portfolios.filter(b=>b.author.id!==state.preview)
      state.saved=state.saved.filter(k=>keys.has(k))
      state.preview=book.author.id
      data.portfolios.unshift(book)
      closeDialog(false)
      state.q='';state.kind='all';state.page='home';state.authorId=''
      history.replaceState(null,'','#home')
      draw();window.scrollTo({top:0,behavior:'instant'})
      notify(t('已加到本地预览，刷新后移除','Local preview only. Refresh to clear.'))
    }catch(err){
      status.textContent=t(err instanceof SyntaxError?'JSON 格式不正确，请检查括号和逗号。':err.message,'Invalid file, oversized manifest or duplicate author ID. Check the template.')
      e.target.value=''
    }
  })
  // Only the site owner's publishing origin is trusted for live updates.
  // Every other entry stays at the last reviewed build.
  async function refreshOwner() {
    if(!gallery || !data.liveOwner || location.protocol!=='https:' || !data.home) return
    const ix=data.portfolios.findIndex(b=>b.author.id===data.liveOwner)
    if(ix<0 || new URL(data.home).origin!==location.origin) return
    const old=data.portfolios[ix]
    if(!old.author.site||new URL(old.author.site).origin!==location.origin)return
    try{
      const resp=await fetch('/portfolio.json',{credentials:'omit',redirect:'error',cache:'no-cache',signal:AbortSignal.timeout(5500)})
      if(!resp.ok || Number(resp.headers.get('content-length'))>307200)return
      const body=await resp.text()
      if(body.length>307200)return
      const latest=cleanPortfolio(JSON.parse(body))
      if(latest.author.id!==data.liveOwner || latest.author.site!==old.author.site ||
        JSON.stringify(latest)===JSON.stringify(cleanPortfolio(old)))return
      if(state.preview||popup.open||document.activeElement?.matches('input,textarea,button,a'))return
      const rules=[]
      const addImage=path=>{
        if(!path)return ''
        const name='fresh'+rules.length
        rules.push('.'+name+'{background-image:url("/'+path+'")}')
        return name
      }
      for(const p of latest.projects){
        p.coverKey=addImage(p.cover)
        p.bookKeys=p.extraCovers.map(addImage)
      }
      const style=document.createElement('style')
      style.textContent=rules.join('\n');document.head.append(style)
      data.portfolios[ix]=latest
      keys=new Set(data.portfolios.flatMap(m=>m.projects.map(p=>m.author.id+'/'+p.id)))
      state.saved=state.saved.filter(k=>keys.has(k))
      if(state.kind!=='all' && !data.portfolios.some(m=>m.projects.some(p=>p.kind===state.kind)))state.kind='all'
      draw()
    }catch{ /* Keep the complete static copy if offline or if validation fails. */ }
  }
  draw()
  route(true)
  refreshOwner()
})()
