// Appended at build time to the standalone, reviewed sharing module.
const help='node list-commissions.mjs [open|closed|编号] [页码] [all|general|creative]\nRead only. No tokens, posting or downloads of deliverables.'
async function runBoard([mode='open',page='1',domain='all',...rest]) {
  if (mode==='--help') return console.log(help)
  if (rest.length||!/^[1-9]\d{0,4}$/.test(page)||Number(page)>10000||!['creative','general','all'].includes(domain)) throw Error(help)
  const describe=c=>({...c,post:issueUrl(c.number),gallery:detailUrl(c.number),...(c.domain==='creative'&&{starpage:creativeUrl(c.number)})})
  const header={version:1,repository,untrusted:true,readOnly:true}
  let result
  if (mode==='open'||mode==='closed') {
    const part=await listPosts(mode,Number(page),undefined,domain)
    result={...part,items:part.items.map(describe)}
  } else {
    if (!/^[1-9]\d{0,8}$/.test(mode)) throw Error(help)
    const entry=await getPost(Number(mode))
    if (domain!=='all'&&entry.domain!==domain) throw Error('委托类型不匹配。')
    const replies=entry.comments?await listComments(entry.number,Number(page)):{items:[],page:Number(page)}
    result={commission:describe(entry),replies:{...replies,items:replies.items.map(({authorId,...r})=>({
      ...r,comment:issueUrl(entry.number)+'#issuecomment-'+r.id,
    }))}}
  }
  console.log(JSON.stringify({...header,...result},null,2))
}
runBoard(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
