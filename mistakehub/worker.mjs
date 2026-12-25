import template from './MistakeHub.html'
const base='/mistakehub'
const pages={
  '':['工作台','Desk'],students:['学生','Students'],homework:['作业','Homework'],
  review:['复核','Review'],mistakes:['错题本','Notebook'],analytics:['学情','Insights'],
  settings:['设置','Settings'],login:['教师登录','Teacher sign-in'],verify:['人机验证','Verification'],classroom:['教师课堂','Classroom']
}
const site='https://kitaku.org'
const auth=base+'/auth/google'
const callback=site+auth+'/callback'
const api=base+'/api/classroom'
const scopes=['openid','email',...['courses.readonly','rosters.readonly','coursework.students.readonly'].map(s=>'https://www.googleapis.com/auth/classroom.'+s)]
const bytes=s=>new TextEncoder().encode(s)
const encode=b=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const random=()=>encode(crypto.getRandomValues(new Uint8Array(32)))
const cookie=(key,v,seconds)=>`__Secure-mh-${key}=${v}; Path=${base}/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`
async function sessionKey(env){
 return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bytes(env.MH_SESSION_SECRET)), 'AES-GCM',false,['encrypt','decrypt'])
}
async function seal(env,type,data,ttl){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const payload=JSON.stringify({...data,exp:Date.now()+ttl*1000})
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes(type)},await sessionKey(env),bytes(payload))
 return cookie(type,encode(new Uint8Array([...iv,...new Uint8Array(cipher)])),ttl)
}
async function openCookie(req,env,type){
 try{
  const item=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Secure-mh-'+type+'='))
  const b=Uint8Array.from(atob(item.split('=')[1].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:bytes(type)},await sessionKey(env),b.slice(12))
  const data=JSON.parse(new TextDecoder().decode(raw))
  return data.exp>Date.now()?data:null
 }catch{return null}
}
const privateHeaders={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const json=(body,status=200)=>Response.json(body,{status,headers:privateHeaders})
function redirect(location,...cookies){
 const headers=new Headers({...privateHeaders,location})
 for(const c of cookies)headers.append('Set-Cookie',c)
 return new Response(null,{status:303,headers})
}
async function classroomFailure(response,operation){
 const status=[400,401,403,404,429].includes(response.status)?response.status:502
 const payload=await response.json().catch(()=>null)
 const reasons=payload?.error?.details?.map(d=>d.reason)||[]
 // Never forward raw Google errors or identifiers.
 const error=reasons.includes('SERVICE_DISABLED')?'disabled':
  reasons.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')?'permission':'request'
 return json({error,operation},status)
}
async function google(req,env,url){
 const path=url.pathname
 if(url.origin!==site)return json({},403)
 const ready=!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET&&env.MH_SESSION_SECRET&&env.MH_TEACHER_EMAIL)
 const session=ready?await openCookie(req,env,'session'):null
 const connected=!!session?.token&&session.email===env.MH_TEACHER_EMAIL.toLowerCase()
 if(path===api+'/status')return json({ready,connected})
 if(path===auth+'/logout'&&req.method==='POST'&&req.headers.get('origin')===site)
  return redirect(base+'/login?lang='+(url.searchParams.get('lang')==='en'?'en':'zh'),cookie('session','',0),cookie('state','',0))
 if(!ready)return json({error:'setup'},503)
 if(req.method!=='GET')return json({},405)
 if(path===auth){
  const state=random(),verifier=random(),lang=url.searchParams.get('lang')==='en'?'en':'zh'
  const params=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:callback,
   response_type:'code',scope:scopes.join(' '),state,prompt:url.searchParams.get('consent')==='1'?'select_account consent':'select_account',
   code_challenge_method:'S256',code_challenge:encode(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(verifier))))})
  return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params,await seal(env,'state',{state,verifier,lang},600))
 }
 if(path===auth+'/callback'){
  const flow=await openCookie(req,env,'state')
  const back=base+'/classroom?lang='+(flow?.lang||'zh')
  const fail=why=>redirect(back.replace('/classroom?','/login?')+'&error='+why,cookie('state','',0))
  if(!flow||flow.state!==url.searchParams.get('state'))return fail('state')
  if(!url.searchParams.get('code'))return fail('cancel')
  try{
   const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
    grant_type:'authorization_code',client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,
    redirect_uri:callback,code_verifier:flow.verifier,code:url.searchParams.get('code')})})
   if(!res.ok)return fail('exchange')
   const {access_token:token,expires_in}=await res.json()
   // OAuth responses may omit scope. Classroom enforces permissions on each read.
   if(!token||!Number.isFinite(expires_in)||expires_in<=30)return fail('exchange')
   const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token}})
   const user=await profile.json()
   if(!profile.ok||user.email_verified!==true||user.email?.toLowerCase()!==env.MH_TEACHER_EMAIL.toLowerCase())return fail('account')
   return redirect(back,cookie('state','',0),await seal(env,'session',{token,email:user.email.toLowerCase()},Math.min(3300,expires_in-30)))
  }catch{return fail('exchange')}
 }
 if(!connected)return json({error:'login'},401)
 const id=url.searchParams.get('course'),work=url.searchParams.get('work')
 const numeric=s=>/^\d{1,30}$/.test(s||'')
 const headers={Authorization:'Bearer '+session.token}
 const root='https://classroom.googleapis.com/v1/courses'
 const params=new URLSearchParams({pageSize:'50'})
 let endpoint=root,field
 if(path===api+'/courses'){
  params.set('teacherId','me')
  params.set('courseStates','ACTIVE')
  field='courses(id,name,section)'
 }else{
  if(!numeric(id))return json({},400)
  const teacher=await fetch(root+'/'+id+'/teachers/me?fields=userId',{headers})
  if(!teacher.ok)return classroomFailure(teacher,'teacher')
  endpoint+='/'+id
  if(path===api+'/students'){
   endpoint+='/students'
   field='students(userId,profile(name(fullName)))'
  }else if(path===api+'/work'){
   endpoint+='/courseWork'
   field='courseWork(id,title,alternateLink)'
  }else if(path===api+'/submissions'&&numeric(work)){
   endpoint+='/courseWork/'+work+'/studentSubmissions'
   field='studentSubmissions(userId,state,alternateLink,assignmentSubmission(attachments(driveFile(id,title,alternateLink))))'
  }else return json({},400)
 }
 params.set('fields','nextPageToken,'+field)
 if(url.searchParams.has('page'))params.set('pageToken',url.searchParams.get('page'))
 const result=await fetch(endpoint+'?'+params,{headers})
 if(!result.ok)return classroomFailure(result,path.slice(api.length+1))
 return json(await result.json())
}

export default {async fetch(request,env){
  const url=new URL(request.url)
  const path=url.pathname
  if(path===auth||path.startsWith(auth+'/')||path.startsWith(api+'/'))
    return google(request,env,url).catch(()=>json({},502))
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
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex','referrer-policy':'no-referrer','x-frame-options':'DENY'}})
}}
