// A complete assessment page. The new tab inherits this app's content
// security policy, which blocks inline scripts, so the page is markup
// plus a script URL (a blob created by the opener). It does not fetch
// the app, the server, or the network.

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function examScript(payload) {
  const data = JSON.stringify(payload || []).replace(/</g, '\\u003c');
  return 'const QUIZ=' + data + ';\n' + examRuntime();
}

export function buildExamHtml(scriptUrl, baseHref) {
  const src = esc(scriptUrl || '');
  const base = baseHref ? '<base href="' + esc(baseHref) + '">' : '';
  const css = baseHref ? '<link rel="stylesheet" href="vendor/katex/katex.min.css">' : '';
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + base + css
    + '<title>Assessment</title><style>'
    + 'body{margin:0;font:16px/1.45 system-ui,Segoe UI,sans-serif;background:#f4f7fb;color:#0f172a}'
    + 'header{position:sticky;top:0;display:flex;justify-content:space-between;gap:12px;align-items:center;'
    + 'padding:12px 18px;background:#0f172a;color:#fff}'
    + 'header strong{font-size:15px} .time{font-variant-numeric:tabular-nums;font-size:20px;font-weight:700}'
    + 'button.home{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer}'
    + 'main{max-width:720px;margin:0 auto;padding:22px 16px 48px}'
    + '.meta{color:#0369a1;font-size:13px;font-weight:700;margin:0 0 6px}'
    + '.hard{display:inline-block;margin-left:8px;padding:1px 6px;border-radius:999px;background:#ffedd5;color:#9a3412;font-size:11px}'
    + 'h1{font-size:20px;margin:0 0 16px}'
    + 'button.opt,button.go{display:block;width:100%;text-align:left;margin:0 0 8px;padding:10px 12px;border-radius:10px;'
    + 'border:1px solid #cbd5e1;background:#fff;font:inherit;cursor:pointer}'
    + 'button.opt.on{border-color:#0284c7;background:#e0f2fe}'
    + 'input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;font:inherit}'
    + '.row{display:flex;gap:8px;margin-top:16px}.row button{width:auto}'
    + 'button.go{width:auto;background:#0284c7;color:#fff;border-color:transparent;font-weight:700}'
    + 'button.go.ghost{background:#fff;color:#0f172a;border-color:#cbd5e1}'
    + '.miss{padding:10px 12px;border-radius:10px;background:#fff;border:1px solid #e2e8f0;margin:0 0 8px}'
    + '.miss b{color:#b91c1c}.k{font-weight:700;color:#0f172a}'
    + '</style></head><body>'
    + '<header><button type="button" class="home" id="home">Back to lab</button>'
    + '<strong id="progress">Assessment</strong><div class="time" id="clock">0:00</div></header>'
    + '<main id="app"></main><script src="' + src + '"><\/script></body></html>';
}

function examRuntime() {
  return [
    'var i=0, picks=[], t0=Date.now(), clock=document.getElementById("clock"), app=document.getElementById("app"), timer=0;',
    'function pad(n){return (n<10?"0":"")+n}',
    'function elapsed(){return Math.floor((Date.now()-t0)/1000)}',
    'function tick(){var s=elapsed();clock.textContent=Math.floor(s/60)+":"+pad(s%60)}',
    'function stopClock(){if(timer){clearInterval(timer);timer=0}}',
    'function backToLab(){try{if(window.opener&&!window.opener.closed)window.opener.focus()}catch(e){} window.close();}',
    'timer=setInterval(tick,250);tick();',
    'var home=document.getElementById("home"); if(home)home.onclick=backToLab;',
    'function norm(s){return String(s||"").trim().toLowerCase().replace(/\\s+/g,"")}',
    'function nearly(a,b,tol){var t=tol!=null?tol:Math.max(1e-9,Math.abs(b)*0.02);return Math.abs(Number(a)-Number(b))<=t}',
    'function grade(q,raw){',
    '  if(q.type==="selection")return Number(raw)===q.answer;',
    '  if(q.type==="calculation")return nearly(raw,q.answer,q.tolerance);',
    '  var okList=(q.accept||[q.answer]).map(norm), got=norm(raw);',
    '  for(var k=0;k<okList.length;k++)if(got&&got===okList[k])return true;',
    '  return false;',
    '}',
    'function paint(el, text){if(!el)return; try{if(window.opener&&!window.opener.closed&&window.opener.atomicFill){window.opener.atomicFill(el, text);return}}catch(e){} el.textContent=text||""}',
    'function show(n){',
    '  var q=QUIZ[n];',
    '  document.getElementById("progress").textContent="Question "+(n+1)+" of "+QUIZ.length;',
    '  var html="<p class=meta>"+esc(q.title)+(q.hard?"<span class=hard>Harder</span>":"")+"</p>";',
    '  html+="<h1>"+esc(q.prompt)+"</h1>";',
    '  if(q.type==="selection"){',
    '    for(var c=0;c<q.choices.length;c++){',
    '      html+="<button type=button class=opt data-i="+c+">"+esc(q.choices[c])+"</button>";',
    '    }',
    '  } else {',
    '    html+="<input id=ans autocomplete=off>";',
    '  }',
    '  html+="<div class=row>";',
    '  if(n>0)html+="<button type=button class=\\"go ghost\\" id=back>Back</button>";',
    '  html+="<button type=button class=go id=next>"+(n===QUIZ.length-1?"Finish":"Next")+"</button></div>";',
    '  app.innerHTML=html;',
    '  paint(app.querySelector("h1"), q.prompt);',
    '  if(q.type==="selection"){var opts0=app.querySelectorAll(".opt"); for(var c0=0;c0<opts0.length;c0++)paint(opts0[c0], q.choices[c0]);}',
    '  var chosen=picks[n]!=null?picks[n]:null;',
    '  if(q.type==="selection"){',
    '    var opts=app.querySelectorAll(".opt");',
    '    for(var j=0;j<opts.length;j++){',
    '      if(Number(opts[j].getAttribute("data-i"))===chosen)opts[j].className="opt on";',
    '      opts[j].onclick=function(){chosen=Number(this.getAttribute("data-i"));for(var a=0;a<opts.length;a++)opts[a].className="opt";this.className="opt on"};',
    '    }',
    '  } else {',
    '    var input=document.getElementById("ans");',
    '    input.placeholder=q.unit||"Your answer";',
    '    if(chosen!=null)input.value=chosen;',
    '    input.focus();',
    '  }',
    '  var back=document.getElementById("back");',
    '  if(back)back.onclick=function(){keep();show(n-1)};',
    '  document.getElementById("next").onclick=function(){',
    '    if(q.type==="selection"){if(chosen==null)return;picks[n]=chosen}',
    '    else {var v=document.getElementById("ans").value;if(!String(v).trim())return;picks[n]=v}',
    '    if(n===QUIZ.length-1)finish();else show(n+1);',
    '  };',
    '  function keep(){if(q.type!=="selection"){var el=document.getElementById("ans");if(el)picks[n]=el.value}}',
    '}',
    'function answerText(q){',
    '  if(q.type==="selection")return q.choices[q.answer]!=null?q.choices[q.answer]:"";',
    '  return String(q.answer)+(q.unit?" "+q.unit:"");',
    '}',
    'function finish(){',
    '  var right=0, items=[], misses="";',
    '  for(var n=0;n<QUIZ.length;n++){',
    '    var q=QUIZ[n], ok=grade(q,picks[n]);',
    '    if(ok)right++;',
    '    items.push({id:q.moduleId,title:q.title,ok:ok,prompt:q.prompt});',
    '    if(!ok)misses+="<div class=miss data-i="+n+"><b>Missed</b> · "+esc(q.title)+"<div class=q></div><div class=ans></div><div class=why></div><div class=sol></div></div>";',
    '  }',
    '  stopClock();',
    '  var sec=elapsed();',
    '  clock.textContent=Math.floor(sec/60)+":"+pad(sec%60);',
    '  app.innerHTML="<p class=meta>Finished</p><h1>"+right+" correct out of "+QUIZ.length+"</h1><p>Time "+Math.floor(sec/60)+":"+pad(sec%60)+"</p>"+misses+"<button type=button class=go id=home2>Back to lab</button>";',
    '  var misses=app.querySelectorAll(".miss");',
    '  for(var m=0;m<misses.length;m++){',
    '    var box=misses[m], qq=QUIZ[Number(box.getAttribute("data-i"))];',
    '    paint(box.querySelector(".q"), qq.prompt);',
    '    paint(box.querySelector(".ans"), "Answer: "+answerText(qq));',
    '    if(qq.reason){var w=box.querySelector(".why"); w.innerHTML="<span class=k>Why. </span><span class=t></span>"; paint(w.querySelector(".t"), qq.reason);}',
    '    var solText=qq.solution||qq.explain; if(solText){var sEl=box.querySelector(".sol"); sEl.innerHTML="<span class=k>Solution. </span><span class=t></span>"; paint(sEl.querySelector(".t"), solText);}',
    '  }',
    '  document.getElementById("progress").textContent="Results";',
    '  var home2=document.getElementById("home2"); if(home2)home2.onclick=backToLab;',
    '  var msg={type:"atomic-assess-done",result:{at:new Date().toISOString(),right:right,done:QUIZ.length,seconds:sec,items:items}};',
    '  try{if(window.opener&&!window.opener.closed)window.opener.postMessage(msg,"*")}catch(e){}',
    '}',
    'function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}',
    'if(!QUIZ.length){app.innerHTML="<h1>No problems in this sitting.</h1>"}else show(0);',
  ].join('\n');
}
