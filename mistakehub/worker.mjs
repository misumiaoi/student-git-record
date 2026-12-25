import template from './MistakeHub.html'
const base='/mistakehub'
const pages={
  '':['工作台','Desk'],students:['学生','Students'],homework:['作业','Homework'],
  review:['复核','Review'],mistakes:['错题本','Notebook'],analytics:['学情','Insights'],
  settings:['设置','Settings'],login:['人机验证','Verification']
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
  const html=template.replace('lang="zh"',en?'lang="en"':'lang="zh"')
    .replace('<title>','<title>'+pages[key][en]+' · ')
    .replace('/*pages*/{}',JSON.stringify(pages))
    .replace('/*route*/""',JSON.stringify(key))
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex'}})
}}
