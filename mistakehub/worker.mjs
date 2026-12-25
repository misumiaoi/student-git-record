import template from './MistakeHub.html'
const base='/mistakehub'
const pages={
  '':['概览','Overview','英语与日语 · 2 份样例作业','English and Japanese · 2 sample submissions'],
  students:['学生','Students','Amy · 日本語 / Jason · English','Amy · Japanese / Jason · English'],
  homework:['作业','Homework','日本語 第 5 課 · English Unit 04','Japanese Lesson 5 · English Unit 04'],
  review:['复核','Review'],
  mistakes:['错题库','Mistakes','助詞 · に → で ／ 过去式 · go → went','Particles · に → で / Past simple · go → went'],
  analytics:['学情','Analytics','样例错题分布 · 助词 1 题，过去式 1 题','Sample errors · 1 particle, 1 past tense'],
  settings:['设置','Settings','点击右上角切换语言，当前选择会随链接保留。','Switch languages at the top right. Links retain your selection.'],
  login:['人机验证','Verification','仅测试人机验证，不会登录。','Verification demo only. This does not sign you in.']
}
export default {async fetch(request,env){
  const url=new URL(request.url)
  const path=url.pathname
  if(path===base+'/api/verify' && request.method==='POST'){
    if(url.hostname!=='kitaku.org'||request.headers.get('origin')!==url.origin)return new Response(null,{status:403})
    if(!env.TURNSTILE_SECRET_KEY)return new Response(null,{status:503})
    const raw=await request.text()
    if(raw.length>4096)return new Response(null,{status:413})
    const token=new URLSearchParams(raw).get('cf-turnstile-response')
    if(typeof token!=='string'||!token||token.length>2048)return new Response(null,{status:400})
    const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token})
    }).then(r=>r.ok?r.json():null).catch(()=>null)
    return new Response(null,{status:!check?503:check.success&&check.hostname===url.hostname&&check.action==='mistakehub_login'?204:403})
  }
  if(path!==base&&!path.startsWith(base+'/'))return new Response(null,{status:404})
  const key=path.slice(base.length+1).replace(/\/$/,'')
  if(!Object.hasOwn(pages,key))return new Response(null,{status:404})
  const en=Number(url.searchParams.get('lang')==='en')
  const link=k=>base+'/'+k+(en?'?lang=en':'')
  const nav='<nav style="display:flex;gap:16px;flex-wrap:wrap;padding:12px 5%">'+Object.entries(pages).map(([k,p])=>
    `<a style="color:#244ba5" ${k===key?'aria-current="page"':''} href="${link(k)}">${p[en]}</a>`).join('')+'</nav>'
  let html=template.replace('</header>','</header>'+nav)
  if(key==='review'){
    html=html.replace('let en=0,i=0','let en='+en+',i=0').replace('en=1-en;render()',`en=1-en;history.replaceState(null,'',location.pathname+(en?'?lang=en':''));document.querySelectorAll('nav a').forEach((a,j)=>{a.search=en?'?lang=en':'';a.textContent=${JSON.stringify(Object.values(pages))}[j][en]});render()`)
  }else{
    const p=pages[key]
    const overview=key===''?`<article><aside><small>${en?'Review queue':'待复核'}</small><h2>Amy · 日本語</h2><figure>図書館（　）勉強します。<br><em>に</em>　<strong>×　で</strong></figure></aside><div style="padding:24px"><h2>${en?'Review student corrections':'核对学生订正'}</h2><p>${en?'Compare the original answer with the correction. Confirm the topic before moving to the next worksheet. Changes last only on the review page.':'对照原答与学生的红笔订正，确认知识点后进入下一份作业。离开复核页后，修改将重置。'}</p><a href="${link('review')}">${en?'Start review':'开始复核'} →</a></div></article>`:''
    const widget=`<form><div class="cf-turnstile" data-sitekey="0x4AAAAAAHAlWvx3WGXwmOF6" data-action="mistakehub_login" data-size="flexible" data-language="${en?'en':'zh-cn'}"></div><button>${en?'Verify':'验证'}</button> <output role="status"></output></form>
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
    <script>document.querySelector('form').onsubmit=async e=>{
      e.preventDefault()
      const response=await fetch('/mistakehub/api/verify',{method:'POST',body:new URLSearchParams(new FormData(e.target))}).catch(()=>null)
      document.querySelector('output').textContent=response?.ok?'${en?'Verified':'验证通过'}':'${en?'Verification unavailable or failed. Retry.':'验证不可用或失败，请重试。'}'
      window.turnstile?.reset()
    }</script>`
    html=html.split('<main>')[0]+`<main><h1>${p[en]}</h1><p>${p[en+2]}</p>${key==='login'?widget:overview||`<a href="${link('review')}">${en?'Review samples':'复核样例作业'} →</a>`}</main>
    <script>document.getElementById('demo').textContent='${en?'Demo':'交互样稿'}';document.getElementById('lang').textContent='${en?'中文':'EN'}';document.getElementById('lang').onclick=()=>location.href='${base}/${key}${en?'':'?lang=en'}'</script>`
  }
  return new Response(html.replace('lang="zh"',en?'lang="en"':'lang="zh"').replace('<title>MistakeHub','<title>'+pages[key][en]+' · MistakeHub'),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex'}})
}}
