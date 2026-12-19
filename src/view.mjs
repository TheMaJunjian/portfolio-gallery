export function makeView(data, state) {
  const en = state.lang === 'en'
  const t = (zh, english) => en ? english : zh
  const tr = (x, k) => en && x[k+'En'] ? x[k+'En'] : x[k]
  const esc = s => String(s ?? '').replace(/[&<>"']/g, x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
  const tags = {read:t('阅读','Reading'),tool:t('工具','Tools'),play:t('互动','Play'),discuss:t('协作','Collaboration'),other:t('其他','Other')}
  const access = {web:t('网页直达','On the web'),ai:t('需配合 AI 使用','Bring your own AI'),login:t('需登录','Sign-in required'),install:t('需安装','Install required')}
  const icons = {
    gift:'<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C1 10 4 1 8 4q3 2 4 5Zm0 0c11 1 8-8 4-5q-3 2-4 5Z"/>',
    book:'<path d="M12 6c-3-2-6-2-10-2v15q6-1 10 1 4-2 10-1V4q-7 0-10 2Zm0 0v14"/>',
    play:'<path d="m8 5 11 7L8 19z"/>',
    search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    close:'<path d="m6 6 12 12m0-12L6 18"/>',
    link:'<path d="m10 13 4-4m-2-3 2-2a4.25 4.25 0 1 1 6 6l-3 3a4 4 0 0 1-6 .2m2 4.8-3 3a4.25 4.25 0 0 1-6-6l3-3a4.1 4.1 0 0 1 6-.2"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    save:'<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1Z"/>',
    sun:'<path d="M12 1v22M1 12h22M4 4l16 16M4 20 20 4"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
    globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.4" ry="9.5"/><path d="M3 9h18M3 15h18"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    gh:'<path fill="currentColor" stroke="none" d="M12 .8A11.5 11.5 0 0 0 8.4 23.2c.6.1.8-.25.8-.56v-2.15c-3.2.69-3.87-1.35-3.87-1.35-.52-1.32-1.28-1.67-1.28-1.67-1.05-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.08-.12-.3-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.17a11 11 0 0 1 5.76 0c2.2-1.48 3.17-1.17 3.17-1.17.62 1.58.23 2.74.11 3.04.74.8 1.18 1.82 1.18 3.08 0 4.42-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.22.67.8.56A11.5 11.5 0 0 0 12 .8Z"/>',
    mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
  }
  const icon = (x,size=19) => `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[x] || ''}</svg>`
  const mark = a => a.mark==='pixel' ? '<svg class="pixel" aria-hidden="true" viewBox="0 0 36 30"><path fill="currentColor" d="M0 18h7V0h7v7h8V0h7v18h7v7h-7v-7h-7v12h-8V18H7v7H0Z"/></svg>' : `<span class="initial">${esc([...a.name][0].toUpperCase())}</span>`
  const galleryMark='<svg class="galmark" width="35" height="35" viewBox="0 0 36 36" aria-hidden="true"><path d="m2 11 16-9 16 9-16 9z" fill="#754fff"/><path d="m2 16 16 9 16-9v5l-16 9-16-9z" fill="#31276c"/><path d="m2 25 16 9 16-9" fill="none" stroke="#845aff" stroke-width="3.1" stroke-linejoin="round"/></svg>'
  const ext = (url, content, cls='')=> `<a href="${esc(url)}" class="${cls}" target="_blank" rel="noopener noreferrer">${content}</a>`
  const gallery = data.mode==='gallery'
  const makers = data.portfolios
  const author = makers[0].author
  const workLink=makers[0].projects.length===1?'#work/'+author.id+'/'+author.featured:'#works'
  const all = makers.flatMap(m=>m.projects.map(p=>({...p,a:m.author,key:m.author.id+'/'+p.id})))
  const find = key => all.find(p=>p.key===key)
  const artwork = p => {
    const block = cls=>`<div aria-hidden="true" class="pic ${cls}">${p.cover && p.coverKey ? '' : '<b>'+esc([...p.title][0])+'</b>'}</div>`
    if (p.art==='books' && p.coverKey) return `<div aria-hidden="true" class="pic books"><i class="sheet ${p.bookKeys[0]}"></i><i class="sheet ${p.bookKeys[1]}"></i><i class="sheet ${p.coverKey}"></i></div>`
    if (p.coverKey) return block('photo '+p.art+' '+p.coverKey)
    if (p.art==='timer') return `<div aria-hidden="true" class="pic timer"><i class="orbit o1"></i><i class="orbit o2"></i><div class="clock"><div class="face"><div class="ticks"></div><span>25:00</span><i></i></div></div><div class="mini">${icon('play',24)}</div></div>`
    if (p.art==='level') return `<div aria-hidden="true" class="pic level"><div class="dial"></div><svg viewBox="0 0 440 220" fill="none"><g stroke="#63deff" opacity=".47" stroke-width="1.2"><path d="m220 23 83 43v90l-83 42-83-42V66z M220 43l64 33v70l-64 33-64-33V76z M220 63l46 24v48l-46 23-46-23V87zM220 23v175M137 66l166 90M137 156l166-90"/></g><path fill="#17ddf556" stroke="#66ffdf" stroke-width="3" d="m220 35 52 48 20 67-72-15-64 11 32-53z"/><g fill="#c1fff6" stroke="#00ebfe" stroke-width="2">${[[220,35],[272,83],[292,150],[220,135],[156,146],[188,93]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g><path stroke="#57cff9" d="M40 72h65l17 17M319 130l18 17h63M41 146h75m212-75h72" opacity=".8"/><path stroke="#6ffff0" stroke-width="4" d="M40 63h35m325 94h-35"/><path stroke="#6ffff0" stroke-width="2" stroke-dasharray="4 4" d="M40 153h47m312-89h-38"/></svg></div>`
    if (p.art==='discuss') return `<div aria-hidden="true" class="pic converse"><div class="talk purple"><i></i></div><div class="talk peach"><i></i></div><div class="talk cream"><i></i></div></div>`
    if (p.art==='files') return `<div aria-hidden="true" class="pic files"><div class="folder"><i></i><i></i><i></i><div>${icon('check',32)}</div></div></div>`
    return block('generic '+p.kind)
  }
  const tag = p=>esc(tr(p,'label') || tags[p.kind])
  const action = (p,cls='button primary') => ext(tr(p,'url'),esc(tr(p,'action')),cls)
  const saveButton = p=>`<button type="button" data-save="${p.key}" aria-pressed="${state.saved.includes(p.key)}" aria-label="${t('收藏','Save')} ${esc(tr(p,'title'))}" class="save">${icon('save',18)}</button>`
  function card(p) {
    return `<article class="card">
      <a class="frame" href="#work/${p.key}" aria-label="${esc(tr(p,'title'))} · ${t('了解详情','Details')}">${artwork(p)}</a>
      ${gallery ? saveButton(p):''}
      <div class="copy">
        <div class="meta"><span>${tag(p)}</span>${p.access!=='web'?`<span class="needs">${access[p.access]}</span>`:''}
         ${gallery ? `<a class="by" href="#author/${p.a.id}">${esc(p.a.name)}</a>`:''}</div>
        <h3><a href="#work/${p.key}">${esc(tr(p,'title'))}</a></h3>
        <p>${esc(tr(p,'summary'))}</p>
        <div class="actions">${action(p,'go')}<button type="button" data-copy="${p.key}" class="copylink" title="${t('复制作品链接','Copy direct link')}" aria-label="${t('复制链接','Copy link')} · ${esc(tr(p,'title'))}">${icon('link',18)}</button></div>
      </div></article>`
  }
  function header() {
    const brand = gallery ? galleryMark+esc(tr(data,'name')) : mark(author)+esc(author.name)
    const github = author.profile?.startsWith('https://github.com/')
    return `<a href="#main" class="skip">${t('跳到正文','Skip to content')}</a><header class="wrap mast">
      <a class="brand" href="#home">${brand}</a>
      <nav aria-label="${t('主导航','Main')}">
      ${gallery?'<a class="requests-tab" href="./commissions/?lang='+state.lang+'">'+t('委托大厅','Requests')+'</a>':''}
      ${gallery?
      `<a class="saved-tab" href="#saved" aria-label="${t('我的收藏','Saved projects')}">${icon('save',17)}<span>${t('收藏','Saved')}</span><small id="favCount">${state.saved.length||''}</small></a>`:
      `<a href="${workLink}" class="worknav">${t('作品集','Works')}</a><a href="#about">${t('关于我','About')}</a>`}
      <button type="button" data-lang class="lang" aria-label="${t('Switch to English','切换为中文')}">${icon('globe',17)}${t('EN','中文')}</button>
      ${gallery ? `<a href="#join" class="button dark join">${icon('plus',16)}${t('收录作品集','Submit')}</a>`:author.profile ? ext(author.profile,(github ? icon('gh',19):icon('link',19))+`<span>${github?'GitHub':t('个人主页','Profile')}</span>`,'contact') : ''}
      </nav></header>`
  }
  function hero(p) {
    return `<section class="hero ${p.coverKey?'hero-photo':''}">
        <div class="panorama">${artwork(p)}</div>
        <div class="shade"></div>
        <div class="feature">
         <div class="kicker"><i></i>${t('本期推荐','Featured')}<span>·</span>${tag(p)}</div>
         <h1>${esc(tr(p,'title'))}</h1><p>${esc(tr(p,'summary'))}</p>
         <div class="hero-actions">
          ${ext(tr(p,'url'),icon(({read:'book',play:'gift'})[p.kind]||'grid',19)+esc(tr(p,'action')),'button light')}
          <a class="explain" href="#work/${p.key}">${p.access==='ai' ? t('玩法说明','How to play') : t('作品详情','About the project')}</a>
         </div>
        </div></section>`
  }
  const chosen = find(author.id+'/'+author.featured)
  function maker(m) {
    const a=m.author, mine=all.filter(p=>p.a.id===a.id)
    const top = mine.find(p=>p.id===a.featured)
    const shots = [top,...mine.filter(p=>p.id!==a.featured)].slice(0,3)
    return `<article class="maker">
        <div class="who">
        <p class="eyeline">${state.preview===a.id ? t('本地预览','Local preview') : t('创作者','Creator')} <span>·</span> ${mine.length} ${t('件作品',mine.length===1?'project':'projects')}</p>
        <h2><a href="#author/${a.id}">${mark(a)}${esc(a.name)}</a></h2>
        <p class="bio">${esc(tr(a,'bio'))}</p>
        <div class="row">${state.preview===a.id?`<button type="button" class="button primary" data-export>${t('下载独立主页','Download website')}</button>`:''}
        <a href="#author/${a.id}" class="button ${state.preview===a.id?'outline':'primary'}">${t('查看作品集','View portfolio')}</a>
        ${a.site&&a.id!==state.preview?ext(a.site,t('独立主页','Personal site'),'button outline'):''}</div></div>
        <div class="spread" data-n="${shots.length}">${shots.map(p=>`<a href="#work/${p.key}" aria-label="${esc(tr(p,'title'))}">${artwork(p)}</a>`).join('')}</div>
        </article>`
  }
  function topics(items) {
    return `<div class="topics" role="group" aria-label="${t('按分类筛选','Filter by type')}">${['all',...Object.keys(tags).filter(k=>items.some(p=>p.kind===k))].map(k=>`<button type="button" data-kind="${k}" aria-pressed="${state.kind===k}">${k==='all'?t('全部','All'):tags[k]}</button>`).join('')}</div>`
  }
  function filtered(items) {
    const q = state.q.trim().toLowerCase()
    return items.filter(p=>(state.kind==='all'||state.kind===p.kind) && (!q||[p.title,p.titleEn,p.summary,p.summaryEn,p.label,p.labelEn,tags[p.kind],p.a.name,p.a.id,p.id].join(' ').toLowerCase().includes(q)))
  }
  function grid(items) {
    const subset=filtered(items)
    return subset.length ? subset.map(card).join('') : `<div class="empty"><h3>${t('没找到匹配的作品','No matches found')}</h3><button type="button" class="button outline" data-reset>${t('清空筛选','Clear filters')}</button></div>`
  }
  function selection() {
    if(!gallery) return all.filter(p=>p!==chosen)
    if(state.page==='saved') return all.filter(p=>state.saved.includes(p.key))
    if(state.page==='author') return all.filter(p=>p.a.id===state.authorId)
    return all
  }
  function main() {
    let top='',label=t('更多作品','More projects')
    const items=selection()
    if(!gallery) top=hero(chosen)
    else if(state.page==='saved') {
      top=`<div class="crumb"><a href="#home">${t('回到广场','Explore')}</a></div>`
      label=t('我的收藏','Saved')
    } else if(state.page==='author') {
      const m=makers.find(m=>m.author.id===state.authorId)
      if(m) top=`<div class="crumb"><a href="#home">${t('全部创作者','All creators')}</a></div><div class="profile"><h1>${mark(m.author)}${esc(m.author.name)}</h1><p>${esc(tr(m.author,'bio'))}</p><div class="profile-links">${m.author.site?ext(m.author.site,t('独立作品站','Personal website')):''}${m.author.profile?ext(m.author.profile,t('作者主页','Profile')):''}</div></div>`
      label=t('全部作品','All projects')
    } else {
      top=`<section class="directory"><div class="introline"><h1>${t('发现创作者','Discover creators')}</h1>
      <a href="#works">${t('按作品浏览','Browse projects')}</a></div>
      <div class="makers">${makers.map(maker).join('')}</div></section>`
      label=t('发现作品','Explore projects')
    }
    const section = items.length ? `<section class="works" id="works">
        <div class="title-row">
         <h2>${label}<small id="count">${filtered(items).length}</small></h2>
         ${gallery || items.length>9 ? `<label class="search">${icon('search',18)}<input type="search" maxlength="80" autocomplete="off" aria-label="${t('搜索作品或作者','Search projects or people')}" placeholder="${t('搜索作品或作者','Search projects or people')}" value="${esc(state.q)}"></label>`:''}
         ${topics(items)}
        </div>
        <div class="grid" id="results">${grid(items)}</div>
      </section>` : state.page==='saved' ?
      `<section class="empty"><h1>${t('还没有收藏','No saved projects yet')}</h1><p>${t('点作品封面上的书签，就能在这台设备上找到它。','Select a bookmark to save a project on this device.')}</p><a class="button primary" href="#home">${t('去发现作品','Explore projects')}</a></section>`:''
    return `${header()}<main class="wrap" id="main">${top}${section}</main>
     <footer class="wrap"><a class="brand" href="#home">${gallery? galleryMark+esc(tr(data,'name')) : mark(author)+esc(author.name)}</a>
     ${gallery?`<a href="#join">${t('如何加入','How to join')}</a>`:`<a href="#about">${t('关于我','About me')}</a>`}
     <a href="#home">${t('回到顶部','Back to top')}</a></footer>`
  }
  function detail(p){
    if(!p) return ''
    const extra=p.links.map(l=>ext(l.url,esc(tr(l,'name')),'textlink')).join('')
    const nearby=p.related.map(k=>find(p.a.id+'/'+k)).filter(Boolean)
    return `<div class="detail-art">${artwork(p)}</div>
    <div class="inside">
     <div class="meta">${tag(p)}<span>·</span>${access[p.access]}</div>
     <h2 id="dialogTitle">${esc(tr(p,'title'))}</h2>
     <p>${esc(tr(p,'details') || tr(p,'summary'))}</p>
     <div class="row">${action(p)}<button type="button" class="button outline" data-copy="${p.key}">${icon('link',17)}${t('复制链接','Copy link')}</button></div>
     <div class="extras">${extra}${p.repo && !tr(p,'url').startsWith(p.repo+'#') ? ext(p.repo,icon('gh',16)+t('作品仓库','Repository'),'textlink'):''}
     ${gallery?`<a class="textlink" href="#author/${p.a.id}">${esc(p.a.name)}</a>`:''}</div>
     ${nearby.length ? `<div class="related"><h3>${t('你可能还喜欢','More by this creator')}</h3>${nearby.map(q=>`<a href="#work/${q.key}">${esc(tr(q,'title'))}</a>`).join('')}</div>`:''}</div>`
  }
  function about(){
    return `<div class="inside about">
      ${mark(author)}<h2 id="dialogTitle">${esc(author.name)}</h2><p>${esc(tr(author,'bio'))}</p>
      <div class="row"><a href="${workLink}" class="button primary">${t('浏览作品','View projects')}</a>${author.profile?ext(author.profile,t('个人主页','Profile'),'button outline'):''}</div>
    </div>`
  }
  function join() {
    return `<div class="inside intake"><h2 id="dialogTitle">${t('收录作品集','Submit a portfolio')}</h2>
      <p>${t('一个创作者只需维护一份 portfolio.json。项目可以是网站、漫画、游戏或需要安装的工具。','Keep one portfolio.json for sites, comics, games and tools.')}</p>
      <h3>${t('先在本机看效果','Preview on this device')}</h3>
      <div class="row"><button class="button outline" type="button" data-template>${t('下载清单模板','Get template')}</button><label class="button outline filelabel">${t('选择 JSON 预览','Preview JSON')}<input type="file" accept=".json,application/json" id="manifestInput"></label></div>
      <p class="hint">${t('导入后可下载独立 HTML 主页。封面使用占位图，只在本机预览，刷新后移除。','Export a standalone HTML site with placeholder art. Nothing is uploaded. Refresh to clear the preview.')}</p>
      <details><summary>${t('请 AI 帮我整理作品','Prepare my list with AI')}</summary><textarea class="prompt" readonly aria-label="${t('给 AI 的提示词','Prompt for AI')}" rows="6">${t('请只用我给出的可公开作品，按附件模板生成一份 UTF-8 的 portfolio.json。保持 version 为 1，author.id 用 GitHub 用户名的小写形式，featured 填推荐作品的 id。每个作品写清楚访客能做什么，标题要简洁，链接用完整的 HTTPS 地址。kind 从 read、play、tool、discuss、other 中选择，access 从 web、ai、login、install 中选择。不要猜测链接、添加私人信息或代我发布。资料缺失时先问我。','Create a UTF-8 portfolio.json using the attached template and only the public projects I give you. Keep version 1. Set author.id to my GitHub username in lowercase. Use an existing project id for featured. Describe what a visitor can do and include an HTTPS link. Use read, play, tool, discuss or other for kind and web, ai, login or install for access. Ask for missing information. Never guess links, add private data or publish for me.')}</textarea></details>
      <p role="status" id="inputStatus" class="feedback"></p>
      <h3>${t('申请收录','Request a listing')}</h3>
      <p class="hint">${t('把清单放进自己的公开 GitHub 仓库，再生成一条可供维护者审核的记录。','Place the file in your public GitHub repo and generate the entry for review.')}</p>
      <form id="request">
        <label>${t('仓库','Repository')}<input name="github" placeholder="owner/repo" required maxlength="160" autocomplete="off"></label>
        <div class="columns"><label>${t('分支','Branch')}<input value="main" name="ref" maxlength="128" required></label>
        <label>${t('清单路径','Manifest path')}<input value="portfolio.json" name="path" maxlength="200" required></label></div>
        <button class="button primary" type="submit">${t('生成收录申请','Prepare request')}</button>
        <div id="requestOutput" aria-live="polite"></div>
      </form>
      <p class="hint">${data.submissionUrl ? ext(data.submissionUrl,t('前往收录入口','Open submission page'),'textlink') :
      t('此版本未开放在线投稿。将申请内容交给维护者，审核后加入名录。','Online submissions are not open. Send the entry to the maintainer for review.')}</p></div>`
  }
  return {main,detail,about,join,grid,filtered,selection,find,icon,tr,t,esc,access}
}
