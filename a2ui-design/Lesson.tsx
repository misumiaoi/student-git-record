import {useEffect, useRef, useState} from 'react';
import {Surfaces, actionMessage} from './surfaces.js';
import {SurfaceView} from './components/SurfaceView.js';

export default function Lesson(){
 const [surface,show]=useState<Surfaces>();
 const [busy,wait]=useState(false);
 const [error,report]=useState('');
 const [wire,inspect]=useState('');
 const [source,setSource]=useState('日本語');
 const key=useRef<HTMLInputElement>(null);
 const topic=useRef<HTMLInputElement>(null);
 const lock=useRef(false);
 const serial=useRef(0);
 async function send(body:Record<string,unknown>,label:string){
  if(lock.current)return;
  const headers:Record<string,string>={'Content-Type':'application/json'};
  if(body.topic){
   if(!key.current?.value.trim())return report('请先填写 DeepSeek API key。');
   headers['X-DeepSeek-Key']=key.current.value.trim();
   key.current.value='';
  }
  lock.current=true;
  wait(true);
  report('');
  try{
   const response=await fetch('/api/lesson',{method:'POST',headers,body:JSON.stringify(body)});
   if(!response.ok)throw new Error(({401:'请检查 DeepSeek 密钥',402:'账户余额不足',429:'请求频繁，请稍后重试'} as Record<number,string>)[response.status]||'暂时无法出题，请重试。');
   const {messages,lesson}=await response.json();
   const next=new Surfaces();
   next.apply(messages);
   if(next.rejected.length||!next.get('lesson'))throw new Error('组件校验失败，请重试。');
   next.onPress(action=>void send({...actionMessage(action),lesson},label));
   serial.current++;
   show(next);
   setSource(label);
   inspect(JSON.stringify({action:body.action,messages},null,2));
  }catch(e){report(e instanceof Error?e.message:'请求失败');}
  finally{lock.current=false;wait(false);}
 }
 useEffect(()=>{document.title='MistakeHub · A2UI';void send({sample:'ja'},'日本語');},[]);
 return <div className="study">
 <style>{`
 @font-face{font-family:StudySC;src:url('/flutter/assets/SourceHanSerifSC-Regular.otf');font-display:swap}
 @font-face{font-family:StudyJP;src:url('/flutter/assets/SourceHanSerif-Regular.otf');font-display:swap}
 .study,.study .a2-surface{--tv-font:StudySC,serif;--tv-font-display:StudySC,serif;--a2ui-font-family-title:StudySC,serif}
 .study .page:lang(ja) .a2-surface,.study .page:lang(ja) .a2-surface *{font-family:StudyJP,StudySC,serif!important;--tv-font:StudyJP,serif;--tv-font-display:StudyJP,serif}
 body:has(.study),#root:has(.study){overflow:auto;height:auto;background:#f3f0e6}
 .study{color:#1f3447;min-height:100dvh;font:16px/1.6 StudySC,serif;background:radial-gradient(#77624522 .8px,transparent 1px) 0 0/16px 16px;--tv-accent:#285678;color-scheme:light}
 .study header,.study nav,.study .line{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
 .study header{background:#fffdf8;border-bottom:1px solid #d8d3c5;padding:18px max(120px,12%) 18px 6%}
 .study strong.logo{font:bold 24px StudySC,serif;border-left:9px solid #b34f36;padding-left:12px}
 .study a{color:#254e71;text-decoration:underline;text-underline-offset:4px;font-size:14px}
 .study .desk{margin:6vh auto;width:min(1080px,92%)}
 .study h1{font:700 clamp(28px,4vw,42px) StudySC,serif;margin:6px 0 26px}
 .study small{color:#785338;font:600 12px StudySC,serif;letter-spacing:1.4px}
 .study .spread{display:grid;grid-template-columns:1.55fr 1fr;gap:28px;align-items:start}
 .study .page,.study form{min-width:0;padding:28px;border:1px solid #d4cebe;border-radius:12px;background:#fffef9;box-shadow:0 3px white,0 4px #cbc2ad,0 9px 18px #4433210c}
 .study .page{background:repeating-linear-gradient(#fffef9 0 35px,#dee7e9 35px 36px);padding:36px;min-height:375px}
 .study .line{margin-bottom:24px}
 .study .stamp{font:600 14px StudySC;color:#a34031;border:1px solid;padding:4px 10px;transform:rotate(-4deg)}
 .study form{background:#f9eed7}
 .study label,.study p,.study summary{display:block;font-size:14px;margin:14px 0}
 .study input,.study .tab{font:inherit;border:1px solid #c7bcaa;border-radius:7px;padding:9px 12px;background:#fffdf8;color:#243e52}
 .study input{width:100%;margin-top:5px;box-sizing:border-box}
 .study .tab,.study summary{cursor:pointer}
 .study .tab[aria-pressed=true],.study .submit{background:#234969;color:white;box-shadow:0 2px #122b42}
 .study .submit{width:100%;margin:8px 0}
 .study pre{font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;background:#163448;color:white;padding:18px;border-radius:8px}
 .study .a2-surface{overflow-wrap:anywhere}
 .study summary{display:list-item}
 @media(max-width:760px){.study .spread{grid-template-columns:100%}.study .page,.study form{padding:20px}.study .desk{margin:24px auto}}
 `}</style>
 <header><strong className="logo">MistakeHub</strong><nav><a href="/flutter/">Flutter 手机版</a><a href="/catalog">Catalog</a><a href="/">Travel A2UI ↗</a><a className="tab" href="https://kitaku.org/mistakehub/login" target="_blank" rel="noopener noreferrer" style={{position:"absolute",right:"5%",top:13,textDecoration:"none"}}>登录 ↗</a></nav></header>
 <div className="desk"><small>STUDY LAB　 /　 A2UI 1.0</small>
 <div className="line"><h1>错题再练</h1><nav>{[['ja','日本語','日语样题'],['en','English','英语样题']].map(([sample,label,text])=>
 <button key={sample} disabled={busy} className="tab" aria-pressed={source===label} onClick={()=>send({sample},label!)}>{text}</button>)}</nav></div>
 <div className="spread"><div>
 <section className="page" lang={source==="日本語"?"ja":"zh"}><div className="line"><small>{source}　/　{source==='DeepSeek'?'模型生成':'免费样题'}</small><span className="stamp">練習</span></div>
 {busy&&<p role="status">正在准备练习…</p>}
 {surface&&<SurfaceView key={serial.current} surfaces={surface} surfaceId="lesson" interactive={!busy}/>}
 </section>
 <details><summary>Wire · 查看本次 A2UI 消息</summary><pre>{wire}</pre></details>
 </div>
 <form onSubmit={e=>{e.preventDefault();const value=topic.current?.value.trim();if(value)void send({topic:value},'DeepSeek')}}>
 <small>DEEPSEEK FLASH</small><h2>出一道新题</h2>
 <label>知识点<input ref={topic} required maxLength={160} defaultValue="日语 N5 · 区分 に 和 で"/></label>
 <label>DeepSeek API key<input required type="password" ref={key} autoComplete="off" placeholder="sk-…"/></label>
 <button className="tab submit" disabled={busy}>用 DeepSeek 出题</button>
 <p>按量计费。密钥仅随本次请求经预览服务转发。请勿输入学生资料。</p>
 {error&&<p role="alert">{error}</p>}
 </form></div></div></div>
}
