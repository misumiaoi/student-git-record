import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=read('worker.mjs','utf8').replace("import template from './MistakeHub.html'",()=> 'const template='+JSON.stringify(read('MistakeHub.html','utf8')))
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const origin='https://kitaku.org'
for(const route of ['','/','/login','/students','/review','/mistakes','/analytics','/homework','/settings']){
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
console.log('OK')
