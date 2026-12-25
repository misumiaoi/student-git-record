import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=read('worker.mjs','utf8').replace("import template from './MistakeHub.html'",()=> 'const template='+JSON.stringify(read('MistakeHub.html','utf8')))
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const origin='https://kitaku.org'
for(const route of ['','/','/login','/students','/review','/mistakes','/analytics','/homework','/settings','/classroom']){
 for(const lang of ['','?lang=en']){
  const r=await worker.fetch(new Request(origin+'/mistakehub'+route+lang),{})
  assert.equal(r.status,200)
  const html=await r.text()
  assert.ok(html.includes('const route='+JSON.stringify(route.slice(1))))
  assert.ok(html.includes('lang="'+(lang?'en':'zh')+'"'))
  assert.match(html,/aria-current/)
  for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/gs)) new Function(s[1])
 }
}
for(const route of ['/','/maimai-queue','/mistakehub/unknown','/mistakehub2'])assert.equal((await worker.fetch(new Request(origin+route),{})).status,404)
const verify=(env={})=>worker.fetch(new Request(origin+'/mistakehub/api/verify',{method:'POST',headers:{origin},body:new URLSearchParams({'cf-turnstile-response':'dummy'})}),env)
assert.equal((await verify()).status,503)
for(const [hostname,action,status] of [['kitaku.org','mistakehub_login',204],['other.org','mistakehub_login',403],['kitaku.org','other',403]]){
 globalThis.fetch=async()=>Response.json({success:true,hostname,action})
 assert.equal((await verify({TURNSTILE_SECRET_KEY:'mock'})).status,status)
}
const auth='/mistakehub/auth/google'
const api='/mistakehub/api/classroom/'
const env={MH_TEACHER_EMAIL:'teacher@example.com',MH_SESSION_SECRET:'local-test',GOOGLE_CLIENT_ID:'mock',GOOGLE_CLIENT_SECRET:'mock'}
const call=(path,cookie='')=>worker.fetch(new Request(origin+path,{headers:{cookie}}),env)
assert.equal((await call(api+'courses')).status,401)
const start=await call(auth)
const params=new URL(start.headers.get('location')).searchParams
const stateCookie=start.headers.get('set-cookie').split(';')[0]
assert.ok(params.get('code_challenge'))
const cb=auth+'/callback?code=test&state='
assert.match((await call(cb+'bad',stateCookie)).headers.get('location'),/error=state/)
let teacher=false
globalThis.fetch=async url=>{
 if(url.includes('oauth2.googleapis.com'))return Response.json({scope:params.get('scope'),access_token:'test',expires_in:3600})
 if(url.includes('userinfo'))return Response.json({email_verified:true,email:teacher?env.MH_TEACHER_EMAIL:'other@example.com'})
 if(url.includes('teachers/me'))return new Response(null,{status:url.includes('/123/')?200:403})
 return Response.json({courses:[]})
}
const callbackUrl=cb+params.get('state')
assert.match((await call(callbackUrl,stateCookie)).headers.get('location'),/error=account/)
teacher=true
const login=await call(callbackUrl,stateCookie)
const session=login.headers.getSetCookie()[1].split(';')[0]
assert.equal((await call(api+'courses',session)).status,200)
assert.equal((await call(api+'courses',session+'bad')).status,401)
assert.equal((await call(api+'students?course=456',session)).status,403)
assert.equal((await call(api+'work?course=123',session)).status,200)
assert.equal((await call(api+'submissions?course=123&work=99',session)).status,200)
console.log('OK')
