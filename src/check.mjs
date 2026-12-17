// The same allow-list is used on the build machine and in the preview dialog.
export function cleanPortfolio(input) {
  function fail(why) { throw new Error(why) }
  function text(v, field, max = 120, required = false) {
    if (v == null && !required) return ''
    if (typeof v !== 'string' || (required && !v.trim()) || v.trim().length > max ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v))
      fail(field + ' 需要有效文字，最多 ' + max + ' 个字符')
    return v.trim()
  }
  function id(v) {
    if (typeof v !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,55}$/.test(v)) fail('id 需使用小写字母、数字、短横线或下划线')
    return v
  }
  function choice(v, set, name) {
    if (!set.includes(v)) fail(name+' 可选值为 '+set.join(' / '))
    return v
  }
  function url(v, required = false) {
    if (!v && !required) return ''
    const s = text(v, 'URL', 1024, true)
    let parsed
    try { parsed = new URL(s) } catch { fail('网址格式不对，请填完整的 https:// 链接') }
    if (!/^https:\/\//i.test(s) || !parsed.hostname || parsed.username || parsed.password ||
        /[\s\\]/.test(s) || parsed.port || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[|.*\.local$)/i.test(parsed.hostname)) fail('仅支持无登录信息的公开 HTTPS 链接')
    return parsed.href
  }
  function media(p) {
    if (!p) return ''
    if (typeof p !== 'string' || !/^media\/[A-Za-z0-9_-]{1,90}\.(png|jpe?g|webp)$/i.test(p)) fail('封面文件应为 media/文件名.jpg、.png 或 .webp')
    return p
  }
  function list(a,n,name) {
    if (a == null) return []
    if (!Array.isArray(a) || a.length > n) fail(name + ' 最多 ' + n + ' 项')
    return a
  }
  if (!input || input.version !== 1 || !input.author || !Array.isArray(input.projects)) fail('需要 version 为 1 的作品集，包含 author 和 projects')
  const a = input.author
  const author = {
    id:id(a.id), name:text(a.name,'作者名',48,true), bio:text(a.bio,'作者简介',260,true),
    bioEn:text(a.bioEn,'作者英文简介',500), profile:url(a.profile), site:url(a.site),
    mark:a.mark === 'pixel' && a.id==='themajunjian' ? 'pixel' : '',
    featured:a.featured ? id(a.featured) : ''
  }
  const ids = new Set()
  const projects = list(input.projects,100,'一份作品集').map((p,i) => {
    if (!p || typeof p!=='object') fail('第 '+(i+1)+' 项无效')
    const key = id(p.id)
    if (ids.has(key)) fail('重复的作品 id '+key)
    ids.add(key)
    const item = {
      id:key, title:text(p.title,'标题',64,true), titleEn:text(p.titleEn,'英文标题',110),
      kind:choice(p.kind,['read','play','tool','discuss','other'],'kind'),
      label:text(p.label,'标签',24), labelEn:text(p.labelEn,'英文标签',36),
      summary:text(p.summary,'简介',120,true),summaryEn:text(p.summaryEn,'英文简介',240),
      details:text(p.details,'说明',650),detailsEn:text(p.detailsEn,'英文说明',1200),
      action:text(p.action,'按钮文字',16,true),actionEn:text(p.actionEn,'英文按钮',36),
      url:url(p.url,true),urlEn:url(p.urlEn),repo:url(p.repo),
      cover:media(p.cover), extraCovers:list(p.extraCovers,2,'书封').map(x=>media(x)),
      art:choice(p.art || 'standard',['standard','portrait','books','timer','level','discuss','files'],'art'),
      access:choice(p.access || 'web',['web','ai','login','install'],'access'),
      links:list(p.links,4,'附加链接').map(l=>({name:text(l?.name,'链接名',36,true),nameEn:text(l?.nameEn,'英文链接名',64),url:url(l?.url,true)})),
      related:list(p.related,5,'关联作品').map(id)
    }
    if (item.art==='books' && (!item.cover || item.extraCovers.filter(Boolean).length!==2)) fail('books 需要主图和两张 extraCovers')
    return item
  })
  if (!projects.length) fail('请至少添加一个作品')
  if (!author.featured) author.featured=projects[0].id
  if (!ids.has(author.featured)) fail('推荐作品的 id 不在清单中')
  for (const p of projects) {
    if (p.related.some(q=>q===p.id || !ids.has(q))) fail('请检查 '+p.id+' 的关联作品')
  }
  return {version:1,author,projects}
}

export function cleanSource(source) {
  const github=source?.github, ref=source?.ref ?? 'main', path=source?.path ?? 'portfolio.json'
  if (typeof github!=='string' || !/^[\w-]{1,39}\/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}$/.test(github) ||
    typeof ref!=='string' || !/^[\w-][\w.-]{0,127}$/.test(ref) ||
    typeof path!=='string' || !/^(?:[\w-]+\/){0,6}portfolio\.json$/.test(path)) throw new Error('请按 owner/repo 填写公开仓库，使用简单分支名和以 portfolio.json 结尾的路径')
  return {github,ref,path}
}
