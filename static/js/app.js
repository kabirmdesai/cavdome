/* CAVDOME app logic: routing, card cutting, highlights only, library, flow, timers, break calculator. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
const store={get(k,d){try{const v=localStorage.getItem('cavdome.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('cavdome.'+k,JSON.stringify(v))}catch(e){}}};
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2600)};
const I=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
async function api(path,body){const r=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});let d={};try{d=await r.json()}catch(e){}if(!r.ok&&!d.error)d.error='The server answered '+r.status+'.';return d}

/* ---------------- routing ---------------- */
const VIEWS={home:'home',cut:'cards',read:'cards',flow:'flow',files:'flow',shortcuts:'flow',library:'library',tools:'tools'};
const TABS=['cut','read'],FTABS=['flow','files','shortcuts'];
const mainNav=new FX.LiquidNav($('#mainNav'),[
  {label:'Home',hash:'home',icon:I('<path d="M3 18a9 9 0 0 1 18 0"/><path d="M2 18h20"/>')},
  {label:'Cards',hash:'cut',icon:I('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>')},
  {label:'Flow',hash:'flow',icon:I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>')},
  {label:'Library',hash:'library',icon:I('<path d="M4 5h4v15H4zM10 5h4v15h-4zM16 6l3.5-1 3 14-3.5 1z"/>')},
  {label:'Tools',hash:'tools',icon:I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>')}],
  {label:'Main',onChange:(i,it)=>{location.hash=it.hash}});
const tabNav=new FX.LiquidNav($('#tabNav'),[
  {label:'Card Cut',hash:'cut',icon:I('<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.2 7.6 20 18M8.2 16.4 20 6"/>')},
  {label:'Highlights Only',hash:'read',icon:I('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h4"/>')}],
  {label:'Card tools',onChange:(i,it)=>{location.hash=it.hash}});
const flowNav=new FX.LiquidNav($('#flowTabs'),[
  {label:'Flow',hash:'flow',icon:I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>')},
  {label:'Files',hash:'files',icon:I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')},
  {label:'Shortcuts',hash:'shortcuts',icon:I('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>')}],
  {label:'Flow pages',onChange:(i,it)=>{location.hash=it.hash}});
let curView=null,curTab=null,curFTab=null;
function applyRoute(){
  let h=location.hash.slice(1).split('?')[0]||'home';if(!VIEWS[h])h='home';const v=VIEWS[h];
  if(v!==curView){$$('.view').forEach(el=>{const on=el.dataset.view===v;el.hidden=!on;if(on&&!document.startViewTransition){el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter')}});curView=v;window.scrollTo({top:0,behavior:'instant'});if(v==='library')renderLib()}
  mainNav.setActive(['home','cards','flow','library','tools'].indexOf(v));
  if(v==='cards'&&h!==curTab){$$('.panel').forEach(p=>{const on=p.dataset.tab===h;p.hidden=!on;if(on){p.classList.remove('enter');void p.offsetWidth;p.classList.add('enter')}});curTab=h;tabNav.setActive(TABS.indexOf(h))}
  if(v==='flow'&&h!==curFTab){$$('.fpanel').forEach(p=>{const on=p.dataset.ftab===h;p.hidden=!on;if(on){p.classList.remove('enter');void p.offsetWidth;p.classList.add('enter')}});curFTab=h;flowNav.setActive(FTABS.indexOf(h));
    $('#flowEm').textContent={flow:'sheet',files:'files',shortcuts:'shortcuts'}[h];if(h==='files')renderDrive();if(h==='flow')renderFlow()}
  requestAnimationFrame(()=>{tabNav.s.ready=false;tabNav.measure();flowNav.s.ready=false;flowNav.measure();mainNav.measure();FX.reveal();if(v==='flow')drawLinks();updResp()});
}
function route(){if(document.startViewTransition&&!FX.REDUCE&&curView!==null){const h=location.hash.slice(1)||'home';if(VIEWS[h]&&VIEWS[h]!==curView){document.startViewTransition(applyRoute);return}}applyRoute()}
addEventListener('hashchange',route);

/* ---------------- home content ---------------- */
$('#marq').innerHTML=(s=>s+s)(['Card Cut','any link','Highlights Only','read copies','Flow','Speech Timer','every round','Break Calculator','Card Library','LD · PF'].map(x=>'<span>'+x+'</span>').join(''));
const REVIEWS=[
  ['PF debater','I dropped our case into Highlights Only and had a clean read copy for my partner before the round started.'],
  ['LD debater','The cites come out complete. Author, quals and date are already there, which used to take me forever.'],
  ['PF coach','My novices flow on it during practice rounds and the timer presets match our event exactly.'],
  ['Public Forum debater','Card Cut pulled the author\'s qualifications off the page so I didn\'t have to dig for them.'],
  ['LD debater','Copying straight into Verbatim keeps the underlining and highlights where I want them.'],
  ['LD coach','The break calculator settled our argument about whether 4-2 clears at a 32 team break.'],
  ['PF debater','Flowing on my laptop while my partner runs prep time in the next tab beats paper.'],
  ['PF debater','I save cards to the library all week and download one speech doc the night before.']];
const rv=(r,i)=>'<figure class="rv glass"><div class="stars">★★★★★</div><q>'+esc(r[1])+'</q><figcaption class="who"><span class="av">'+'ABCDEFGHJK'[i%10]+'</span><span>Sample reviewer<small>'+esc(r[0])+'</small></span></figcaption></figure>';
const half=Math.ceil(REVIEWS.length/2),r1=REVIEWS.slice(0,half).map(rv).join(''),r2=REVIEWS.slice(half).map((r,i)=>rv(r,i+half)).join('');
$('#reviews').innerHTML='<div class="rv-track">'+r1+r1+'</div><div class="rv-track rev">'+r2+r2+'</div>';
const FAQ=[
  ['What does Card Cut do with a link?','It opens the article, reads the text and fills in the author, qualifications, publication, date and URL. If you type the argument, it picks the passage that proves it, writes a tag and marks the underlining and highlighting.'],
  ['What does Highlights Only keep?','The tags, the evidence names and every highlighted word, in order and exactly as written. Nothing else from the PDF comes through.'],
  ['Which PDFs work with Highlights Only?','PDFs saved from Word or Verbatim, and PDFs highlighted in a viewer like Preview or Acrobat. A scan or photo of paper has no text inside it, so it can\'t be read.'],
  ['Why did a site get skipped?','Some publishers block automated readers. If that happens, copy the article text into Card Cut and the cite fields still fill in.'],
  ['Will the cards paste into Verbatim?','Yes. Copy card keeps underlining, highlighting and shrunk text as formatting, so Word and Verbatim keep it when you paste.'],
  ['Where is my flow and library saved?','In your browser on this device. Download a speech doc from the Library page to keep a copy anywhere else.']];
$('#faq').innerHTML=FAQ.map((q,i)=>'<div class="qa'+(i===0?' open':'')+'"><button type="button" aria-expanded="'+(i===0)+'">'+esc(q[0])+'<i></i></button><div class="a"><div><p>'+esc(q[1])+'</p></div></div></div>').join('');
$('#faq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const q=b.parentElement,o=!q.classList.contains('open');q.classList.toggle('open',o);b.setAttribute('aria-expanded',o)});
$('#heroForm').addEventListener('submit',e=>{e.preventDefault();const q=$('#heroQ').value.trim();location.hash='cut';if(!q){setTimeout(()=>$('#cUrl').focus(),400);return}$('#cUrl').value=q;setTimeout(()=>$('#btnCut').click(),400)});

/* prep book spreads */
const DTXT='<span class="u h">If there is no struggle there is no progress.</span> <span class="s">Those who profess to favor freedom and yet</span> <span class="u">deprecate agitation are men who want crops without plowing up the ground</span><span class="s">; they want rain without thunder and lightning.</span> <span class="u h">Power concedes nothing without a demand.</span> <span class="u">It never did and it never will.</span>';
FX.book([
 {label:'Cover',html:'<div class="sh" style="left:7%;top:14%;width:36%;text-align:center"><svg viewBox="0 0 120 70" style="width:46%;color:#256644" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M12 60a48 48 0 0 1 96 0"/><path d="M34 60a26 26 0 0 1 52 0" opacity=".5"/><path d="M4 60h112"/></svg><div style="font:900 7em/.9 var(--f-display);letter-spacing:.06em;color:#173A2A;margin-top:.15em">CAVDOME</div><div class="bmono" style="margin-top:1.2em">Prep book · cards · flows · tools</div></div><div class="sh bnote" style="left:58%;top:16%;width:32%;transform:rotate(2.5deg)"><b>Open me</b><span>Each spread is one part of getting ready for a round.</span></div><div class="sh bhand" style="left:60%;top:66%;width:30%;transform:rotate(-3deg)">drag the page to turn it</div>'},
 {label:'Cutting a card',html:'<div class="sh slip tape sweep" style="left:5%;top:9%;width:40%;transform:rotate(-1.4deg)"><div class="t">Progress depends on sustained pressure from the people who want change.</div><div class="c"><b>Douglass, 1857</b> [Frederick Douglass, abolitionist and orator; "West India Emancipation," speech at Canandaigua, New York, August 3, 1857]</div><p>'+DTXT+'</p></div><div class="sh bhand" style="left:56%;top:10%;width:36%">1. Tag the claim in your words</div><div class="sh bhand" style="left:56%;top:26%;width:36%">2. Cite who, when and where</div><div class="sh bhand" style="left:56%;top:42%;width:36%">3. Underline the warrant</div><div class="sh bhand" style="left:56%;top:58%;width:36%">4. Highlight what you read aloud</div><div class="sh bnote" style="left:60%;top:74%;width:28%;transform:rotate(-2deg)"><b>Shrink the rest</b><span>Context stays on the page.</span></div>'},
 {label:'Flowing the round',html:'<div class="sh flowmini" style="left:5%;top:9%;width:40%"><div><h5>A Const</h5><p>C1 jobs</p><p>C2 trade</p><p>Impact: poverty</p></div><div><h5>B Const</h5><p>C1 inflation</p><p>C2 debt</p><p class="x">No link to jobs</p></div><div><h5>A Rebuttal</h5><p>N/U on inflation</p><p>Turn debt</p><p>Extend C1</p></div><div><h5>B Rebuttal</h5><p>Frontline C1</p><p class="x">Turn is wrong</p><p>?</p></div></div><div class="sh bnote" style="left:57%;top:12%;width:33%;transform:rotate(1.8deg)"><b>Answer everything</b><span>The empty box on your flow is the card you still need.</span></div><div class="sh bhand" style="left:58%;top:60%;width:32%;transform:rotate(-2deg)">cut a card for the question mark</div>'},
 {label:'Writing a block',html:'<div class="sh slip" style="left:6%;top:11%;width:38%;transform:rotate(1deg)"><div class="bmono" style="margin-bottom:1em">Block · answers to their card</div><div class="bhand" style="font-size:2.6em;line-height:1.25">1. Non-unique<br>2. No link<br>3. Link turn<br>4. Impact defense</div></div><div class="sh bnote" style="left:56%;top:14%;width:34%;transform:rotate(-2deg)"><b>One card per number</b><span>Cut each answer in Card Cut and save it to the library.</span></div>'},
 {label:'Before the round',html:'<div class="sh slip tape" style="left:7%;top:12%;width:36%;transform:rotate(-1deg)"><div class="bmono" style="margin-bottom:1em">Round checklist</div><div class="bhand" style="font-size:2.5em;line-height:1.3">Make a read copy of the case<br>Set the speech timer<br>Download the speech doc</div></div><div class="sh bnote" style="left:57%;top:18%;width:32%;transform:rotate(2deg)"><b>Walk in ready</b><span>Everything you need lives in the Tools and Library pages.</span></div>'}]);

/* ---------------- card rendering ---------------- */
const HL={g:'#A6E58A',y:'#FFEE6E',c:'#86E4EE'};
const FONTS={calibri:"Carlito, Calibri, Arial, sans-serif",times:"Tinos, 'Times New Roman', serif",arial:"Arimo, Arial, sans-serif"};
const prefs=Object.assign({hl:'g',cite:'comma',font:'calibri'},store.get('prefs',{}));
function bodyHTML(body,ul,hl,shrink){const n=body.length,u=new Uint8Array(n),h=new Uint8Array(n);(ul||[]).forEach(([a,b])=>u.fill(1,a,b));(hl||[]).forEach(([a,b])=>{h.fill(1,a,b);u.fill(1,a,b)});
  const segs=[];let last=0;body.replace(/\n+/g,(m,i)=>{segs.push([last,i]);last=i+m.length;return m});segs.push([last,n]);
  return segs.filter(([a,b])=>body.slice(a,b).trim()).map(([a,b])=>{let s='',i=a;while(i<b){const ku=u[i],kh=h[i];let j=i+1;while(j<b&&u[j]===ku&&h[j]===kh)j++;const t=esc(body.slice(i,j));
    s+=kh?'<span style="text-decoration:underline;font-weight:bold;background-color:'+HL[prefs.hl]+'">'+t+'</span>':ku?'<span style="text-decoration:underline">'+t+'</span>':(shrink?'<span style="font-size:8pt">'+t+'</span>':t);i=j}return'<p>'+s+'</p>'}).join('')}
function citeShort(c){const y=String(c.year||'');return prefs.cite==='short'?[c.last,y.slice(-2)].filter(Boolean).join(' '):[c.last,y].filter(Boolean).join(', ')}
function citeLong(c){const p=[],who=[c.author,c.quals].filter(Boolean).join(', ');if(who)p.push(who);const t=[];if(c.title)t.push('“'+c.title+',”');if(c.pub)t.push(c.pub);if(c.date)t.push(c.date);if(t.length)p.push(t.join(' '));if(c.url)p.push(c.url);p.push('accessed '+(c.accessed||today()));return'['+p.join('; ')+']'}
function exportHTML(card){return'<div style="font-family:'+FONTS[prefs.font]+';font-size:11pt;color:#000"><p style="margin:0 0 3pt;font-size:13pt;font-weight:bold">'+esc(card.tag)+'</p><p style="margin:0 0 6pt"><b style="font-size:13pt">'+esc(citeShort(card.cite))+'</b> '+esc(citeLong(card.cite))+'</p>'+card.html.replace(/<p>/g,'<p style="margin:0 0 6pt">')+'</div>'}
function copyHTML(html,text){const fb=()=>{const d=document.createElement('div');d.contentEditable='true';d.style.cssText='position:fixed;left:-9999px;top:0';d.innerHTML=html;document.body.appendChild(d);const r=document.createRange();r.selectNodeContents(d);const s=getSelection();s.removeAllRanges();s.addRange(r);let ok=false;try{ok=document.execCommand('copy')}catch(e){}s.removeAllRanges();d.remove();toast(ok?'Copied with formatting':'Copy blocked. Select the card and press Ctrl+C.')};
  try{if(navigator.clipboard&&window.ClipboardItem)navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]).then(()=>toast('Copied with formatting'),fb);else fb()}catch(e){fb()}}
/* ---------------- card cut editor ---------------- */
const F=['last','year','author','quals','title','pub','date','url','accessed'];
const readCite=()=>{const o={};F.forEach(k=>o[k]=$('#f-'+k).value.trim());return o};
function renderCite(){const c=readCite(),s=citeShort(c);$('#cardCite').innerHTML=(s?'<b>'+esc(s)+'</b> ':'')+(s||c.author||c.url?esc(citeLong(c)):'')}
F.forEach(k=>$('#f-'+k).addEventListener('input',renderCite));$('#f-accessed').value=today();
function applyPrefs(){$('#paper').style.fontFamily=FONTS[prefs.font];$('#fontSel').value=prefs.font;$('#citeStyle').value=prefs.cite;$$('.sw').forEach(b=>b.setAttribute('aria-pressed',b.dataset.hl===prefs.hl?'true':'false'));renderCite()}
applyPrefs();
$('#fontSel').onchange=e=>{prefs.font=e.target.value;store.set('prefs',prefs);applyPrefs()};$('#citeStyle').onchange=e=>{prefs.cite=e.target.value;store.set('prefs',prefs);applyPrefs()};
const body=$('#cardBody');
function loadEditor(c){F.forEach(k=>$('#f-'+k).value=(c.cite&&c.cite[k])||'');if(!$('#f-accessed').value)$('#f-accessed').value=today();$('#cardTag').textContent=c.tag||'';body.innerHTML=c.html||'';renderCite();const p=$('#paper');p.classList.remove('flash');void p.offsetWidth;p.classList.add('flash')}
const st=(m,k)=>{const s=$('#cutStatus');s.className='status'+(k?' '+k:'');s.textContent=m};
$('#btnCut').onclick=async()=>{const url=$('#cUrl').value.trim(),text=$('#cText').value.trim(),claim=$('#cClaim').value.trim();if(!url&&!text){st('Paste a link or the article text.','err');return}
  const btn=$('#btnCut');btn.classList.add('busy');st(url?'Opening the article…':'Cutting the text…');
  const d=await api('/api/cut',url?{url,claim}:{text,claim});btn.classList.remove('busy');if(d.error){st(d.error,'err');return}
  if(d.fulltext)$('#cText').value=d.fulltext;const cite=d.cite||Object.assign(readCite(),{accessed:readCite().accessed||today()});
  loadEditor({tag:d.tag,cite,html:bodyHTML(d.body,d.underline,d.highlight,false)});if(d.cite)$('#citeBox').open=true;st('Card cut. Adjust anything with the toolbar.','ok')};
$('#btnHand').onclick=()=>{const t=$('#cText').value.trim();if(!t){st('Paste the article text first.','err');return}body.innerHTML=t.split(/\n+/).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');st('Text is in the card. Select and mark it.','ok')};
$('#btnNew').onclick=()=>{F.forEach(k=>$('#f-'+k).value='');$('#f-accessed').value=today();$('#cardTag').textContent='';body.innerHTML='';['cUrl','cClaim','cText'].forEach(i=>$('#'+i).value='');renderCite();st('')};
const inBody=()=>{const s=getSelection();return s.rangeCount&&body.contains(s.anchorNode)&&!s.isCollapsed};
const ex=(c,v)=>{try{document.execCommand('styleWithCSS',false,true)}catch(e){}document.execCommand(c,false,v)};
function underlined(n){let el=n.parentElement;while(el&&el!==body){if(el.tagName==='U'||(el.style.textDecorationLine||el.style.textDecoration||'').includes('underline'))return true;el=el.parentElement}return false}
function shrink(on){if(on){const w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),l=[];while(w.nextNode()){const n=w.currentNode;if(n.nodeValue.trim()&&!underlined(n))l.push(n)}l.forEach(n=>{const p=n.parentElement;if(p!==body&&p.tagName==='SPAN'&&p.childNodes.length===1)p.style.fontSize='8pt';else{const s=document.createElement('span');s.style.fontSize='8pt';n.replaceWith(s);s.appendChild(n)}})}
  else body.querySelectorAll('span').forEach(s=>{if(s.style.fontSize==='8pt')s.style.fontSize=''});$('[data-cmd="shrink"]').setAttribute('aria-pressed',on)}
function cmd(c){if(c==='shrink')return shrink($('[data-cmd="shrink"]').getAttribute('aria-pressed')!=='true');
  if(c==='condense'){const ps=$$('p',body);if(ps.length>1){ps.slice(1).forEach(p=>{ps[0].append(' ');while(p.firstChild)ps[0].appendChild(p.firstChild);p.remove()})}return}
  if(!inBody())return toast('Select text in the card first.');if(c==='hl')ex('hiliteColor',HL[prefs.hl]);else if(c==='u')ex('underline');else if(c==='b')ex('bold');else if(c==='clear')ex('removeFormat')}
$$('#toolbar .tb,#toolbar .sw').forEach(b=>b.addEventListener('mousedown',e=>e.preventDefault()));
$$('#toolbar .tb').forEach(b=>b.onclick=()=>cmd(b.dataset.cmd));
$$('#toolbar .sw').forEach(b=>b.onclick=()=>{prefs.hl=b.dataset.hl;store.set('prefs',prefs);applyPrefs();if(inBody())cmd('hl')});
$('#sizeSel').onchange=e=>{const pt=e.target.value;e.target.value='';if(!pt)return;if(!inBody())return toast('Select text in the card first.');try{document.execCommand('styleWithCSS',false,false)}catch(x){}document.execCommand('fontSize',false,'7');body.querySelectorAll('font[size="7"]').forEach(f=>{const s=document.createElement('span');s.style.fontSize=pt+'pt';while(f.firstChild)s.appendChild(f.firstChild);f.replaceWith(s)})};
body.addEventListener('keydown',e=>{const m={F9:'u',F10:'b',F11:'hl',F12:'clear'}[e.key];if(m){e.preventDefault();cmd(m)}});
[body,$('#cardTag')].forEach(el=>el.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))}));
const editorCard=()=>({tag:$('#cardTag').innerText.trim(),cite:readCite(),html:body.innerHTML.trim()});
$('#btnCopy').onclick=()=>{const c=editorCard();if(!body.innerText.trim())return toast('The card is empty.');copyHTML(exportHTML(c),c.tag+'\n'+citeShort(c.cite)+' '+citeLong(c.cite)+'\n'+body.innerText)};
$('#btnSave').onclick=()=>{if(!body.innerText.trim())return toast('Cut a card before saving.');saveCard(editorCard())};

/* ---------------- highlights only (PDF read copy) ---------------- */
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfReady=null;
function loadPdfJs(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(pdfReady)return pdfReady;
  pdfReady=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=PDFJS+'pdf.min.js';sc.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';ok(window.pdfjsLib)};sc.onerror=()=>{pdfReady=null;no(new Error('load'))};document.head.appendChild(sc)});return pdfReady}
const hoSt=(m,k)=>{const s=$('#hoStatus');s.className='status'+(k?' '+k:'');s.textContent=m};
const hoBar=f=>{const b=$('#hoBar');if(f==null){b.hidden=true;return}b.hidden=false;b.firstElementChild.style.width=Math.round(f*100)+'%'};
const mctx=document.createElement('canvas').getContext('2d');
/* a pixel is highlight-colored when it is light and clearly tinted (not white or gray).
   Dark pixels are the letters themselves and are left out of the count, so colored text such as a blue link is not mistaken for highlighting. */
const light=(r,g,b)=>Math.max(r,g,b)>=150;
const colored=(r,g,b)=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b);return mx>=150&&mx-mn>=45};
async function readPage(lib,page){
  const S=2,vp=page.getViewport({scale:S}),cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:ctx,viewport:vp,intent:document.hidden?'print':'display'}).promise; /* display draws every viewer highlight; print skips requestAnimationFrame so a hidden tab still finishes */
  const tc=await page.getTextContent(),px=ctx.getImageData(0,0,cv.width,cv.height).data,W=cv.width,H=cv.height;
  const fontInfo={};const font=id=>{if(id in fontInfo)return fontInfo[id];let f=null;try{if(page.commonObjs.has(id))f=page.commonObjs.get(id)}catch(e){}
    const nm=((f&&f.name)||'')+' '+(((tc.styles[id]||{}).fontFamily)||'');return fontInfo[id]={bold:!!(f&&(f.bold||f.black))||/bold|black|heavy|semibold|demi/i.test(nm),fam:(tc.styles[id]||{}).fontFamily||'sans-serif'}};
  const lines=[];let cur=null;
  for(const it of tc.items){if(!('str' in it)){continue}
    const tx=lib.Util.transform(vp.transform,it.transform),fh=Math.hypot(tx[2],tx[3]);
    if(!it.str.length||fh<1){if(it.hasEOL&&cur)cur.eol=true;continue}
    if(Math.abs(tx[1])>0.01*fh||Math.abs(tx[2])>0.01*fh){if(it.hasEOL&&cur)cur.eol=true;continue} /* skip rotated text */
    const x0=tx[4],base=tx[5],w=it.width*S,f=font(it.fontName);
    if(!cur||cur.eol||Math.abs(base-cur.base)>fh*.5||x0<cur.x1-fh*2){cur={base,size:fh/S,x0,x1:x0,chars:[],eol:false};lines.push(cur)}
    else if(x0-cur.x1>fh*.15&&cur.chars.length&&!/\s/.test(cur.chars[cur.chars.length-1].c)&&!/^\s/.test(it.str))cur.chars.push({c:' ',hl:null,b:f.bold});
    /* per-character x ranges, proportional to measured glyph widths */
    mctx.font='100px '+f.fam;const ws=[...it.str].map(c=>Math.max(mctx.measureText(c).width,1)),tot=ws.reduce((a,b)=>a+b,0);
    const y0=Math.max(0,Math.floor(base-fh*.62)),y1=Math.min(H-1,Math.ceil(base-fh*.05));let x=x0;
    [...it.str].forEach((c,k)=>{const cw=w*ws[k]/tot,a=Math.max(0,Math.floor(x+cw*.15)),b=Math.min(W-1,Math.ceil(x+cw*.85));x+=cw;
      let hl=null;if(!/\s/.test(c)){let n=0,on=0;for(let yy=y0;yy<=y1;yy++)for(let xx=a;xx<=b;xx++){const o=(yy*W+xx)*4,R=px[o],G=px[o+1],B=px[o+2];if(!light(R,G,B))continue;n++;if(colored(R,G,B))on++}hl=n>=3?on/n>=.6:false}
      cur.chars.push({c,hl,b:f.bold})});
    cur.x1=x0+w;cur.size=Math.max(cur.size,fh/S);if(it.hasEOL)cur.eol=true}
  cv.width=cv.height=0;const right=Math.max(0,...lines.map(l=>l.x1));
  return lines.map(l=>{const words=[];let wd=null;l.chars.forEach(ch=>{if(/\s/.test(ch.c)){wd=null;return}if(!wd){wd={cs:[]};words.push(wd)}wd.cs.push(ch)});
    words.forEach(w=>{const cs=w.cs,n=cs.length,h=cs.filter(c=>c.hl).length;w.t=cs.map(c=>c.c).join('').replace(/[\uFB00-\uFB06]/g,m=>m.normalize('NFKC'));w.bold=cs.filter(c=>c.b).length*2>n;w.hl=h*2>n;w.ht=w.t;
      /* drop punctuation at either end of a highlighted word when that punctuation itself was not highlighted */
      if(w.hl){let i=0,j=n;const P=c=>!/[\p{L}\p{N}]/u.test(c.c);while(i<j&&P(cs[i])&&!cs[i].hl)i++;while(j>i&&P(cs[j-1])&&!cs[j-1].hl)j--;w.ht=cs.slice(i,j).map(c=>c.c).join('').replace(/[\uFB00-\uFB06]/g,m=>m.normalize('NFKC'))||w.t}});
    return{size:l.size,words,wrapped:l.x1>=right-(right-l.x0)*.12}}).filter(l=>l.words.length)}
const YEAR=/(^|\D)(\d{2}|(19|20)\d{2})(\D|$)|\bet al\b|\bn\.?d\.?(\W|$)/i;
function structure(lines){
  const txt=l=>l.words.map(w=>w.t).join(' ');
  const allBold=l=>l.words.every(w=>w.bold)&&!l.words.some(w=>w.hl);
  const citeRun=(l,next)=>{let k=0;while(k<l.words.length&&l.words[k].bold&&!l.words[k].hl)k++;if(!k||k>8)return 0;const run=l.words.slice(0,k).map(w=>w.t).join(' ');
    if(!YEAR.test(run)||!/[A-Z]/.test(run))return 0;if(k<l.words.length)return k;
    return next&&next.words.length&&!next.words[0].bold?k:0};
  const cites=[];lines.forEach((l,i)=>{const k=citeRun(l,lines[i+1]);if(k)cites.push({i,k})});
  const used=new Set(cites.map(c=>c.i)),starts=new Map(),tagSizes=[];
  /* the tag is the bold paragraph right above the cite. Walk up only while the line above wrapped onto the next one,
     so a separate bold paragraph (an analytic or heading) is not glued onto the tag. */
  cites.forEach(c=>{const tag=[];let j=c.i-1;const ref=j>=0?lines[j].size:0;
    while(j>=0&&tag.length<8&&!used.has(j)&&allBold(lines[j])&&Math.abs(lines[j].size-ref)<=ref*.15&&(tag.length===0||lines[j].wrapped)){tag.unshift(j);used.add(j);j--}
    tag.forEach(i=>tagSizes.push(lines[i].size));
    starts.set(tag.length?tag[0]:c.i,{tag:tag.map(i=>txt(lines[i])).join(' '),name:lines[c.i].words.slice(0,c.k).map(w=>w.t).join(' ')})});
  tagSizes.sort((a,b)=>a-b);const tagSize=tagSizes.length?tagSizes[tagSizes.length>>1]:12.5;
  /* text between cards: headings and analytics, i.e. bold lines at tag size or bigger with nothing highlighted */
  const between=l=>allBold(l)&&l.size>=tagSize-.6;
  const blocks=[];let cur=null;
  const flush=()=>{if(cur&&(cur.tag||cur.name||cur.body.length))blocks.push({tag:cur.tag,name:cur.name,body:cur.body.join(' '),between:cur.between});cur=null};
  lines.forEach((l,i)=>{
    if(starts.has(i)){flush();const s=starts.get(i);cur={tag:s.tag,name:s.name,body:[]};return}
    if(used.has(i))return;
    if(between(l)){if(cur&&cur.between&&i>0&&lines[i-1].wrapped&&between(lines[i-1])){cur.tag+=' '+txt(l);return}flush();cur={tag:txt(l),name:'',body:[],between:true};return}
    const hw=l.words.filter(w=>w.hl).map(w=>w.ht);if(!hw.length)return;
    if(!cur||cur.between){if(cur&&cur.between){flush()}cur={tag:'',name:'',body:[]}}cur.body.push(...hw)});
  flush();return blocks}
let hoBlocks=[];
function hoHTML(forExport){const F=forExport?'font-family:'+FONTS[prefs.font]+';':'';return hoBlocks.map(b=>(b.tag?'<p class="ho-tag" style="'+F+'margin:0 0 2pt;font-size:13pt;font-weight:bold">'+esc(b.tag)+'</p>':'')+(b.name?'<p class="ho-cite" style="'+F+'margin:0 0 4pt;font-size:13pt;font-weight:bold">'+esc(b.name)+'</p>':'')+(b.body?'<p class="ho-body" style="'+F+'margin:0 0 16pt;font-size:11pt">'+esc(b.body)+'</p>':'')).join('')}
const hoText=()=>hoBlocks.map(b=>[b.tag,b.name,b.body].filter(Boolean).join('\n')).join('\n\n');
async function hoRun(file){if(!file)return;if(!/pdf$/i.test(file.type)&&!/\.pdf$/i.test(file.name)){hoSt('That file isn\'t a PDF.','err');return}
  $('#hoName').textContent=file.name;$('#hoOut').innerHTML='';hoBlocks=[];hoSt('Opening the PDF…');hoBar(0);
  let lib;try{lib=await loadPdfJs()}catch(e){hoBar(null);hoSt('Couldn\'t load the PDF reader. Check your connection and try again.','err');return}
  let doc;try{doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise}catch(e){hoBar(null);hoSt(/password/i.test(e&&e.name||'')?'That PDF is password protected.':'That PDF couldn\'t be opened.','err');return}
  const all=[];for(let p=1;p<=doc.numPages;p++){hoSt('Reading page '+p+' of '+doc.numPages+'…');const page=await doc.getPage(p);all.push(...await readPage(lib,page));page.cleanup();hoBar(p/doc.numPages)}
  doc.destroy();hoBar(null);
  if(!all.length){hoSt('No text found. A scanned or photographed PDF has no text inside it to read.','err');return}
  hoBlocks=structure(all).filter(b=>b.body||b.tag||b.name);const nh=hoBlocks.filter(b=>b.body).length;
  if(!all.some(l=>l.words.some(w=>w.hl))){hoSt('No highlighting found in this PDF.','err');$('#hoOut').innerHTML=hoHTML(false);return}
  $('#hoOut').innerHTML=hoHTML(false);const nc=hoBlocks.filter(b=>b.name).length;hoSt('Done. '+nc+' card'+(nc===1?'':'s')+' found.','ok');const p=$('#hoOut').closest('.paper');p.classList.remove('flash');void p.offsetWidth;p.classList.add('flash')}
$('#hoFile').addEventListener('change',e=>{hoRun(e.target.files[0]);e.target.value=''});
const hoDrop=$('#hoDrop');['dragenter','dragover'].forEach(ev=>hoDrop.addEventListener(ev,e=>{e.preventDefault();hoDrop.classList.add('over')}));
['dragleave','drop'].forEach(ev=>hoDrop.addEventListener(ev,e=>{e.preventDefault();hoDrop.classList.remove('over')}));
hoDrop.addEventListener('drop',e=>hoRun(e.dataTransfer.files[0]));
$('#hoOut').style.fontFamily=FONTS[prefs.font];
$('#hoCopy').onclick=()=>{if(!hoBlocks.length)return toast('Upload a PDF first.');copyHTML('<div style="color:#000">'+hoHTML(true)+'</div>',hoText())};
$('#hoDoc').onclick=()=>{if(!hoBlocks.length)return toast('Upload a PDF first.');const html='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>CAVDOME read copy</title></head><body>'+hoHTML(true)+'</body></html>';
  const nm=($('#hoName').textContent||'case').replace(/\.pdf$/i,'');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'application/msword'}));a.download=nm+' (read copy).doc';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};

/* ---------------- library ---------------- */
function saveCard(c){const lib=store.get('lib',[]);lib.unshift(Object.assign({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),saved:new Date().toISOString()},c));store.set('lib',lib);toast('Saved to your library')}
function renderLib(){const q=($('#libQ').value||'').toLowerCase(),lib=store.get('lib',[]),g=$('#libGrid');
  const list=lib.filter(c=>!q||(c.tag+' '+JSON.stringify(c.cite)+' '+c.html.replace(/<[^>]+>/g,' ')).toLowerCase().includes(q));
  if(!lib.length){g.innerHTML='<div class="empty" style="grid-column:1/-1">'+I('<path d="M4 5h4v15H4zM10 5h4v15h-4zM16 6l3.5-1 3 14-3.5 1z"/>')+'<p>No saved cards yet. Save cards from Card Cut and they collect here.</p><a class="btn sm" href="#cut">Cut a card</a></div>';return}
  g.innerHTML=list.map(c=>'<article class="lcard glass" data-id="'+c.id+'"><b>'+esc(c.tag||'Untitled card')+'</b><span class="cs">'+esc(citeShort(c.cite||{}))+'</span><div class="pv">'+esc(c.html.replace(/<[^>]+>/g,' ').trim())+'</div><div class="row"><button class="btn xs" data-act="open" type="button">Edit</button><button class="btn xs ghost" data-act="copy" type="button">Copy</button><button class="btn xs ghost" data-act="del" type="button">Delete</button></div></article>').join('')||'<div class="empty" style="grid-column:1/-1">No cards match that filter.</div>'}
$('#libQ').addEventListener('input',renderLib);
$('#libGrid').addEventListener('click',e=>{const b=e.target.closest('[data-act]'),a=e.target.closest('.lcard');if(!a)return;const lib=store.get('lib',[]),c=lib.find(x=>x.id===a.dataset.id);if(!c)return;const act=b?b.dataset.act:'open';
  if(act==='copy')copyHTML(exportHTML(c),c.tag);else if(act==='del'){if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Sure?';setTimeout(()=>{b.dataset.armed='';b.textContent='Delete'},2500);return}store.set('lib',lib.filter(x=>x.id!==c.id));renderLib()}
  else{location.hash='cut';setTimeout(()=>loadEditor(c),250)}});
$('#libDoc').onclick=()=>{const lib=store.get('lib',[]);if(!lib.length)return toast('Save some cards first.');
  const html='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>CAVDOME speech doc</title></head><body>'+lib.map(exportHTML).join('<p>&nbsp;</p>')+'</body></html>';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'application/msword'}));a.download='cavdome-speech-doc-'+new Date().toISOString().slice(0,10)+'.doc';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};

/* ---------------- flow ---------------- */
/* Flows live in a drive of folders. A flow has sheets; a sheet has one column per speech; each column is its own stack of
   contentions, and each contention is a list of bullet lines. A line can answer lines in the column before it:
   `re` holds their ids and `q` the exact text that was selected. */
const FLOWCOLS={pf:['A Constructive','B Constructive','A Rebuttal','B Rebuttal','A Summary','B Summary','A Final Focus','B Final Focus'],ld:['AC','NC','1AR','NR','2AR']};
const FROM_POLICY={'1AC':'A Constructive','1NC':'B Constructive','2AC':'A Rebuttal','Block':'B Rebuttal','1AR':'A Summary','2NR':'B Summary','2AR':'A Final Focus'};
const uid=()=>Math.random().toString(36).slice(2,10);
const newSec=named=>({id:uid(),name:'',named:!!named,items:[]});
const newSheet=name=>({name:name||'Sheet',cols:{}});
const textItems=t=>String(t||'').split('\n').map(x=>x.replace(/^\s*[•\-]\s*/,'').trimEnd()).filter(x=>x.trim()).map(x=>({id:uid(),t:x}));
/* bring flows saved by older versions of the site up to date (old Policy flows become PF) */
function fixSheet(sh,fmt){const key=c=>fmt==='policy'&&FROM_POLICY[c]||c,cols={};
  if(Array.isArray(sh.secs)){const multi=sh.secs.length>1;sh.secs.forEach(sec=>Object.keys(sec.cells||{}).forEach(c=>{const items=sec.cells[c];if(items&&items.length)(cols[key(c)]||(cols[key(c)]=[])).push({id:uid(),name:sec.name||'',named:!!sec.name||multi,items})}));delete sh.secs}
  else Object.entries(sh.cols||{}).forEach(([c,v])=>{if(Array.isArray(v)){cols[key(c)]=v;return}const items=textItems(v);if(items.length)cols[key(c)]=[{id:uid(),name:'',named:false,items}]});
  sh.cols=cols;sh.name=sh.name||'Sheet';return sh}
function fixFlow(f){f.sheets=Array.isArray(f.sheets)&&f.sheets.length?f.sheets:[newSheet('Case')];f.sheets.forEach(sh=>fixSheet(sh,f.fmt));
  if(!FLOWCOLS[f.fmt])f.fmt='pf';if(!(f.cur>=0&&f.cur<f.sheets.length))f.cur=0;f.name=f.name||'Untitled flow';f.parent=f.parent||null;f.updated=f.updated||Date.now();return f}

/* ---------------- drive (folders and flows) ---------------- */
let drive=store.get('drive',null);
if(!drive||!Array.isArray(drive.flows)||!Array.isArray(drive.folders)){drive={folders:[],flows:[],cur:null};const old=store.get('flow',null);
  if(old&&Array.isArray(old.sheets)){const f=fixFlow(Object.assign(old,{id:uid(),name:'My flow',parent:null,created:Date.now(),updated:Date.now()}));drive.flows.push(f);drive.cur=f.id}}
else drive.flows.forEach(fixFlow);
const saveDrive=()=>store.set('drive',drive);
function makeFlow(parent,name){const f=fixFlow({id:uid(),name:name||'Untitled flow',parent:parent||null,fmt:'pf',sheets:[newSheet('Case')],cur:0,created:Date.now(),updated:Date.now()});drive.flows.push(f);saveDrive();return f}
let flow=drive.flows.find(f=>f.id===drive.cur)||drive.flows[0]||makeFlow(null);drive.cur=flow.id;saveDrive();
const saveFlow=()=>{flow.updated=Date.now();saveDrive()};
const byName=(a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'});
const folderById=id=>drive.folders.find(f=>f.id===id);
const kidFolders=p=>drive.folders.filter(f=>(f.parent||null)===p).sort(byName);
const kidFlows=p=>drive.flows.filter(f=>(f.parent||null)===p).sort(byName);
function pathOf(id){const out=[];let f=folderById(id);while(f){out.unshift(f);f=folderById(f.parent)}return out}
function under(id){const ids=new Set([id]);let grew=true;while(grew){grew=false;drive.folders.forEach(f=>{if(ids.has(f.parent)&&!ids.has(f.id)){ids.add(f.id);grew=true}})}return ids}
const crumbs=id=>'<a href="#files" data-go="">Files</a>'+pathOf(id).map(f=>'<span aria-hidden="true">›</span><a href="#files" data-go="'+f.id+'">'+esc(f.name)+'</a>').join('');
const when=t=>{const d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?'today '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'})};
const FOLDER_I='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 7a2 2 0 0 1 2-2h4.2l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const FLOW_I='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M5.5 8.5h1.5M11 11h2M17 13.5h1.5"/></svg>';
const EVT={pf:'PF',ld:'LD'};
let cwd=store.get('driveCwd',null);if(cwd&&!folderById(cwd))cwd=null;
function goFolder(id){cwd=id||null;store.set('driveCwd',cwd);$('#dq').value='';if(location.hash.slice(1)!=='files')location.hash='files';else renderDrive()}
function openFlow(id){const f=drive.flows.find(x=>x.id===id);if(!f)return;flow=f;drive.cur=id;saveDrive();sel.clear();if(location.hash.slice(1)==='flow')renderFlow();else location.hash='flow'}

/* dialogs */
const dlg=$('#dlg');
function dialog(title,body,okLabel,danger,init){return new Promise(res=>{$('#dlgT').textContent=title;$('#dlgB').innerHTML=body;const ok=$('#dlgOk');ok.textContent=okLabel||'OK';ok.classList.toggle('danger',!!danger);
  dlg.returnValue='';const done=()=>{dlg.removeEventListener('close',done);res(dlg.returnValue==='ok')};dlg.addEventListener('close',done);dlg.showModal();if(init)init()})}
async function askName(title,val,okLabel){const ok=await dialog(title,'<input class="in" id="dlgIn" maxlength="80" autocomplete="off" value="'+esc(val||'')+'">',okLabel,false,()=>{const i=$('#dlgIn');i.focus();i.select();i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();dlg.close('ok')}}});
  const v=ok?$('#dlgIn').value.trim():'';return ok&&v?v:null}
async function askFolder(title,skip,current){const rows=['<label class="pick"><input type="radio" name="dest" value=""'+(current?'':' checked')+'>'+FOLDER_I+'<span>Files (top level)</span></label>'];
  const walk=(p,d)=>kidFolders(p).forEach(f=>{if(f.id===skip)return;rows.push('<label class="pick" style="padding-left:'+(12+d*20)+'px"><input type="radio" name="dest" value="'+f.id+'"'+(f.id===current?' checked':'')+'>'+FOLDER_I+'<span>'+esc(f.name)+'</span></label>');walk(f.id,d+1)});walk(null,1);
  if(!await dialog(title,'<div class="picks">'+rows.join('')+'</div>','Move here'))return undefined;const r=$('#dlgB input[name="dest"]:checked');return r?(r.value||null):undefined}

/* drive actions */
const itemOf=(kind,id)=>kind==='folder'?folderById(id):drive.flows.find(f=>f.id===id);
function afterDriveChange(){if(!drive.flows.some(f=>f.id===flow.id)){flow=[...drive.flows].sort((a,b)=>b.updated-a.updated)[0]||makeFlow(null);drive.cur=flow.id}
  if(cwd&&!folderById(cwd))cwd=null;store.set('driveCwd',cwd);saveDrive();renderDocBar();if(curFTab==='files')renderDrive();if(curFTab==='flow')renderFlow()}
async function renameItem(kind,id){const o=itemOf(kind,id);if(!o)return;const v=await askName(kind==='folder'?'Rename folder':'Rename flow',o.name,'Rename');if(v){o.name=v;afterDriveChange()}}
function moveTo(kind,id,dest){const o=itemOf(kind,id);if(!o||(o.parent||null)===(dest||null))return false;
  if(kind==='folder'&&dest&&under(id).has(dest)){toast('A folder can\'t go inside itself.');return false}o.parent=dest||null;afterDriveChange();toast('Moved to '+(dest?folderById(dest).name:'Files'));return true}
async function moveItem(kind,id){const o=itemOf(kind,id);if(!o)return;const d=await askFolder('Move “'+o.name+'” to…',kind==='folder'?id:null,o.parent||null);if(d!==undefined)moveTo(kind,id,d)}
async function deleteItem(kind,id){const o=itemOf(kind,id);if(!o)return;
  if(kind==='flow'){if(!await dialog('Delete “'+o.name+'”?','<p class="sub">The flow is deleted from this browser. This can\'t be undone.</p>','Delete',true))return;drive.flows=drive.flows.filter(f=>f.id!==id)}
  else{const ids=under(id),nf=drive.flows.filter(f=>ids.has(f.parent)).length,nd=ids.size-1;
    const inside=nf||nd?'<p class="sub">This also deletes '+[nd?nd+' folder'+(nd===1?'':'s'):'',nf?nf+' flow'+(nf===1?'':'s'):''].filter(Boolean).join(' and ')+' inside it. This can\'t be undone.</p>':'<p class="sub">The folder is empty.</p>';
    if(!await dialog('Delete “'+o.name+'”?',inside,'Delete',true))return;drive.folders=drive.folders.filter(f=>!ids.has(f.id));drive.flows=drive.flows.filter(f=>!ids.has(f.parent))}
  afterDriveChange();toast('Deleted')}
async function newFolder(){const v=await askName('New folder','','Create');if(!v)return;drive.folders.push({id:uid(),name:v,parent:cwd||null,created:Date.now()});saveDrive();renderDrive()}
async function newFlow(parent){const v=await askName('New flow','Untitled flow','Create');if(!v)return;const f=makeFlow(parent,v);openFlow(f.id);toast('Made “'+v+'”')}

/* drive page */
function tileHTML(kind,o,search){const meta=kind==='folder'?(()=>{const n=drive.flows.filter(f=>under(o.id).has(f.parent)).length;return n+' flow'+(n===1?'':'s')})():EVT[o.fmt]+' · edited '+when(o.updated);
  const where=search?' · in '+(o.parent?pathOf(o.parent).map(f=>f.name).join(' › '):'Files'):'';
  return'<div class="dt '+kind+(kind==='flow'&&o.id===flow.id?' cur':'')+'" draggable="true" tabindex="0" data-kind="'+kind+'" data-id="'+o.id+'"><span class="dic">'+(kind==='folder'?FOLDER_I:FLOW_I)+'</span><span class="dn" title="'+esc(o.name)+'">'+esc(o.name)+'</span><span class="dm">'+esc(meta+where)+'</span><button class="dmore" type="button" aria-label="Options for '+esc(o.name)+'">⋯</button></div>'}
function renderDrive(){const q=$('#dq').value.trim().toLowerCase(),g=$('#dGrid');$('#dPath').innerHTML=q?'<a href="#files" data-go="'+(cwd||'')+'">Search results</a>':crumbs(cwd);
  const fs=q?drive.folders.filter(f=>f.name.toLowerCase().includes(q)).sort(byName):kidFolders(cwd),ls=q?drive.flows.filter(f=>f.name.toLowerCase().includes(q)).sort(byName):kidFlows(cwd);
  let h='';if(fs.length)h+='<h3 class="dh">Folders</h3><div class="dgrid">'+fs.map(f=>tileHTML('folder',f,q)).join('')+'</div>';
  if(ls.length)h+='<h3 class="dh">Flows</h3><div class="dgrid">'+ls.map(f=>tileHTML('flow',f,q)).join('')+'</div>';
  g.innerHTML=h||'<div class="empty">'+FOLDER_I+'<p>'+(q?'Nothing matches “'+esc(q)+'”.':'This folder is empty. Make a folder for a topic or tournament, or start a flow here.')+'</p></div>'}
$('#dq').addEventListener('input',renderDrive);
$('#dNewFolder').onclick=newFolder;$('#dNewFlow').onclick=()=>newFlow(cwd);
document.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();goFolder(a.dataset.go||null)});
const dmenu=$('#dMenu');let menuFor=null;
function openMenu(btn,kind,id){menuFor={kind,id};dmenu.querySelector('[data-a="open"]').textContent=kind==='folder'?'Open folder':'Open flow';dmenu.hidden=false;
  const r=btn.getBoundingClientRect(),w=dmenu.offsetWidth,h=dmenu.offsetHeight;dmenu.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';dmenu.style.top=(r.bottom+h+8>innerHeight?r.top-h-6:r.bottom+6)+'px';dmenu.querySelector('button').focus()}
const closeMenu=()=>{dmenu.hidden=true;menuFor=null};
document.addEventListener('pointerdown',e=>{if(!dmenu.hidden&&!e.target.closest('#dMenu')&&!e.target.closest('.dmore'))closeMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dmenu.hidden)closeMenu()});
dmenu.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!menuFor)return;const{kind,id}=menuFor;closeMenu();
  ({open:()=>kind==='folder'?goFolder(id):openFlow(id),rename:()=>renameItem(kind,id),move:()=>moveItem(kind,id),del:()=>deleteItem(kind,id)})[b.dataset.a]()});
const dg=$('#dGrid');
dg.addEventListener('click',e=>{const t=e.target.closest('.dt');if(!t)return;const m=e.target.closest('.dmore');if(m)return dmenu.hidden||menuFor.id!==t.dataset.id?openMenu(m,t.dataset.kind,t.dataset.id):closeMenu();
  t.dataset.kind==='folder'?goFolder(t.dataset.id):openFlow(t.dataset.id)});
dg.addEventListener('keydown',e=>{const t=e.target.closest('.dt');if(!t||e.target!==t)return;if(e.key==='Enter')t.click();if(e.key==='F2'){e.preventDefault();renameItem(t.dataset.kind,t.dataset.id)}if(e.key==='Delete'){e.preventDefault();deleteItem(t.dataset.kind,t.dataset.id)}});
dg.addEventListener('contextmenu',e=>{const t=e.target.closest('.dt');if(!t)return;e.preventDefault();openMenu(t.querySelector('.dmore'),t.dataset.kind,t.dataset.id)});
/* drag a tile onto a folder or onto a folder in the path above */
let dragging=null;
dg.addEventListener('dragstart',e=>{const t=e.target.closest('.dt');if(!t)return;dragging={kind:t.dataset.kind,id:t.dataset.id};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',t.dataset.id);t.classList.add('drag')});
dg.addEventListener('dragend',()=>{dragging=null;$$('.dt.drag,.over').forEach(x=>x.classList.remove('drag','over'))});
const dropTarget=e=>{const t=e.target.closest('.dt.folder,#dPath a[data-go]');return t&&dragging&&!(t.dataset.id&&t.dataset.id===dragging.id)?t:null};
['dGrid','dPath'].forEach(id=>{const el=$('#'+id);
  el.addEventListener('dragover',e=>{const t=dropTarget(e);$$('.over').forEach(x=>x!==t&&x.classList.remove('over'));if(!t)return;e.preventDefault();e.dataTransfer.dropEffect='move';t.classList.add('over')});
  el.addEventListener('drop',e=>{const t=dropTarget(e);if(!t)return;e.preventDefault();const d=dragging;t.classList.remove('over');moveTo(d.kind,d.id,t.dataset.kind==='folder'?t.dataset.id:(t.dataset.go||null))})});

/* the open flow: its folder path, name and actions */
function renderDocBar(){$('#docPath').innerHTML=crumbs(flow.parent);$('#docName').textContent=flow.name}
$('#docRename').onclick=()=>renameItem('flow',flow.id);/* moving the open flow takes you out of the flow and into the folder it went to */
$('#docMove').onclick=async()=>{const d=await askFolder('Move “'+flow.name+'” to…',null,flow.parent||null);if(d!==undefined&&moveTo('flow',flow.id,d))goFolder(d)};$('#docDel').onclick=()=>deleteItem('flow',flow.id);$('#docNew').onclick=()=>newFlow(flow.parent);

/* ---------------- flow sheet ---------------- */
const fg=$('#flowgrid');
const sheet=()=>flow.sheets[flow.cur]||flow.sheets[0];
const fcols=()=>FLOWCOLS[flow.fmt];
const sideOf=(c,i)=>flow.fmt==='pf'?(c.startsWith('A')?'aff':'neg'):(i%2===0?'aff':'neg');
const colSecs=c=>{const sh=sheet();if(!Array.isArray(sh.cols[c])||!sh.cols[c].length)sh.cols[c]=[newSec(false)];return sh.cols[c]};
function eachItem(fn){const sh=sheet();Object.keys(sh.cols).forEach(c=>sh.cols[c].forEach(sec=>sec.items.forEach(it=>fn(it,sec,c))))}
function findSec(id){const sh=sheet();for(const c in sh.cols){const a=sh.cols[c],k=a.findIndex(s=>s.id===id);if(k>=0)return{col:c,secs:a,k,sec:a[k]}}return null}
function findItem(id){const sh=sheet();for(const c in sh.cols)for(const sec of sh.cols[c]){const k=sec.items.findIndex(x=>x.id===id);if(k>=0)return{col:c,sec,arr:sec.items,k,it:sec.items[k]}}return null}
const isReply=it=>!!((it.re&&it.re.length)||it.q);
function quoteOf(it){if(it.q)return it.q;return(it.re||[]).map(id=>{const r=findItem(id);return r?r.it.t:''}).filter(Boolean).join(' / ')}
const itemEl=id=>fg.querySelector('.fi[data-id="'+id+'"]');
function itemHTML(it){const r=isReply(it),q=r?quoteOf(it):'';
  return'<div class="fi'+(r?' reply':'')+(sel.has(it.id)?' sel':'')+'" data-id="'+it.id+'">'+(r?'<div class="fq" title="'+esc(q)+'">↳ '+esc(q)+'</div>':'')+'<div class="frow"><button class="fdot" type="button" tabindex="-1" aria-label="Select this line"></button><div class="fx" contenteditable="true" spellcheck="false">'+esc(it.t)+'</div></div></div>'}
function colBodyHTML(c){let n=0;return colSecs(c).map(sec=>{const k=sec.named?++n:0;
  return'<div class="fsb" data-sec="'+sec.id+'">'+(sec.named?'<div class="fsec"><span class="fsec-n">'+k+'</span><input class="fsec-name" value="'+esc(sec.name)+'" placeholder="Contention '+k+' name" aria-label="Contention '+k+' name"><button class="fsec-del" type="button" title="Remove this contention" aria-label="Remove contention '+k+'">×</button></div>':'')+'<div class="fcell" data-sec="'+sec.id+'">'+sec.items.map(itemHTML).join('')+'</div></div>'}).join('')}
function renderFlow(){$('#flowFmt').value=flow.fmt;const C=fcols();renderDocBar();
  $('#sheets').innerHTML=flow.sheets.map((s,i)=>'<button class="sheet-tab" role="tab" aria-selected="'+(i===flow.cur)+'" data-i="'+i+'" type="button">'+esc(s.name)+'</button>').join('');
  fg.innerHTML=C.map((c,i)=>{const sd=sideOf(c,i);return'<div class="fcol '+sd+'" data-col="'+esc(c)+'"><div class="fh">'+esc(c)+'<span>'+(sd==='aff'?(flow.fmt==='pf'?'A':'Aff'):(flow.fmt==='pf'?'B':'Neg'))+'</span></div><div class="fbody">'+colBodyHTML(c)+'</div><button class="fadd" type="button">+ Contention</button></div>'}).join('')+'<svg class="flinks" aria-hidden="true"></svg>';
  sel.clear();updResp();drawLinksSoon()}
function renderCol(c){const el=[...fg.querySelectorAll('.fcol')].find(x=>x.dataset.col===c);if(!el)return renderFlow();el.querySelector('.fbody').innerHTML=colBodyHTML(c);drawLinksSoon()}
function refreshQuotes(){fg.querySelectorAll('.fi.reply').forEach(el=>{const r=findItem(el.dataset.id),q=el.querySelector('.fq');if(r&&q){const t=quoteOf(r.it);q.textContent='↳ '+t;q.title=t}})}

/* caret helpers for the plain-text line editors */
function caretOff(el){const s=getSelection();if(!s.rangeCount||!el.contains(s.anchorNode))return 0;const r=s.getRangeAt(0),pre=document.createRange();pre.selectNodeContents(el);pre.setEnd(r.startContainer,r.startOffset);return pre.toString().length}
function caretEnd(el){const s=getSelection();if(!s.rangeCount)return 0;const r=s.getRangeAt(0),pre=document.createRange();pre.selectNodeContents(el);pre.setEnd(r.endContainer,r.endOffset);return pre.toString().length}
function rangeAt(el,a,b){const r=document.createRange(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0,t,sa=false,sb=false;
  while((t=w.nextNode())){const L=t.length;if(!sa&&a<=pos+L){r.setStart(t,a-pos);sa=true}if(!sb&&b<=pos+L){r.setEnd(t,b-pos);sb=true;break}pos+=L}
  if(!sa){r.selectNodeContents(el);r.collapse(false)}else if(!sb)r.setEnd(el,el.childNodes.length);return r}
function focusItem(id,off){const el=itemEl(id);if(!el)return;const x=el.querySelector('.fx');x.focus();const s=getSelection(),L=x.textContent.length,o=off==null?L:Math.min(off,L);s.removeAllRanges();s.addRange(rangeAt(x,o,o))}
function onEdgeLine(el,up){const s=getSelection();if(!s.rangeCount)return true;const r=s.getRangeAt(0).cloneRange();r.collapse(up);const rc=r.getClientRects()[0];if(!rc)return true;
  const er=el.getBoundingClientRect(),lh=parseFloat(getComputedStyle(el).lineHeight)||22;return up?rc.top-er.top<lh*.75:er.bottom-rc.bottom<lh*.75}

/* item edits */
function addItemAfter(id,text){const r=findItem(id),it={id:uid(),t:text||''};r.arr.splice(r.k+1,0,it);return{it,r}}
function dropRefs(ids,mapTo){eachItem(it=>{if(!it.re||!it.re.some(x=>ids.has(x)))return;if(mapTo){it.re=[...new Set(it.re.map(x=>ids.has(x)?mapTo:x))];return}if(!it.q)it.q=quoteOf(it);it.re=it.re.filter(x=>!ids.has(x))})}
function removeItem(id,mapTo){const r=findItem(id);if(!r)return;dropRefs(new Set([id]),mapTo);r.arr.splice(r.k,1);return r}
function newLineIn(cell){const f=findSec(cell.dataset.sec);if(!f)return;const arr=f.sec.items,last=arr[arr.length-1];
  if(last&&!last.t.trim())return focusItem(last.id);const it={id:uid(),t:''};arr.push(it);saveFlow();renderCol(f.col);focusItem(it.id,0)}
function addContention(c){const secs=colSecs(c),s0=secs[0];let t;if(secs.length===1&&!s0.named&&!s0.items.length){s0.named=true;t=s0}else{t=newSec(true);secs.push(t)}
  saveFlow();renderCol(c);const inp=fg.querySelector('.fsb[data-sec="'+t.id+'"] .fsec-name');if(inp){inp.focus();inp.scrollIntoView({block:'nearest',behavior:'smooth'})}}

/* responding: select lines (bullets) or highlight text, then Tab or the Respond button */
const sel=new Set();let selAnchor=null;
function paintSel(){fg.querySelectorAll('.fi').forEach(el=>el.classList.toggle('sel',sel.has(el.dataset.id)));updResp()}
function clearSel(){if(!sel.size)return;sel.clear();paintSel()}
function selectRange(a,b){const ea=itemEl(a),eb=itemEl(b);if(!ea||!eb||ea.parentElement!==eb.parentElement){sel.clear();sel.add(b);return paintSel()}
  const all=[...ea.parentElement.children].map(e=>e.dataset.id),i=all.indexOf(a),j=all.indexOf(b);sel.clear();all.slice(Math.min(i,j),Math.max(i,j)+1).forEach(x=>sel.add(x));paintSel()}
function textSel(){const s=getSelection();if(!s.rangeCount||s.isCollapsed||!s.anchorNode)return null;const n=s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement,x=n&&n.closest('.fx');
  if(!x||!fg.contains(x)||!x.contains(s.focusNode))return null;return{x,text:s.toString(),rect:s.getRangeAt(0).getBoundingClientRect()}}
function respond(ids,quote){ids=ids.filter(id=>findItem(id));if(!ids.length)return;const C=fcols(),rs=ids.map(findItem),ci=Math.max(...rs.map(r=>C.indexOf(r.col)));
  if(ci<0||ci>=C.length-1)return toast('There is no column after '+(C[ci]||'this one')+'.');
  if(!quote&&!rs.some(r=>r.it.t.trim()))return toast('Type the line before answering it.');
  /* the answer goes into the matching contention of the next column: same name, else same position, else the last one */
  const src=rs[0],srcSecs=colSecs(src.col),si=srcSecs.indexOf(src.sec),col=C[ci+1],tg=colSecs(col),nm=src.sec.named&&src.sec.name.trim().toLowerCase();
  const sec=(nm&&tg.find(s=>s.named&&s.name.trim().toLowerCase()===nm))||tg[Math.min(Math.max(si,0),tg.length-1)],arr=sec.items,it={id:uid(),t:'',re:ids};if(quote)it.q=quote;
  const last=arr[arr.length-1];if(last&&!last.t.trim()&&!isReply(last))arr.pop();arr.push(it);clearSel();saveFlow();renderCol(col);focusItem(it.id,0)}
function respondNow(fromId){if(sel.size){const order=[...fg.querySelectorAll('.fi')].map(e=>e.dataset.id).filter(id=>sel.has(id));return respond(order,'')}
  const ts=textSel();if(ts){const id=ts.x.closest('.fi').dataset.id,full=ts.x.textContent;return respond([id],ts.text&&ts.text.trim()!==full.trim()?ts.text.trim():'')}
  if(fromId)respond([fromId],'')}
const respBtn=$('#fResp');
function updResp(){if(curView!=='flow'||curFTab!=='flow'){respBtn.hidden=true;return}let rect=null;
  if(sel.size){const els=[...sel].map(itemEl).filter(Boolean);if(els.length)rect=els[els.length-1].getBoundingClientRect()}else{const ts=textSel();if(ts)rect=ts.rect}
  if(!rect||!rect.width&&!rect.height){respBtn.hidden=true;return}respBtn.hidden=false;respBtn.style.left=Math.max(8,Math.min(innerWidth-respBtn.offsetWidth-8,rect.right+8))+'px';respBtn.style.top=Math.max(8,rect.top-4)+'px'}
respBtn.addEventListener('mousedown',e=>e.preventDefault());respBtn.onclick=()=>respondNow();
document.addEventListener('selectionchange',updResp);addEventListener('scroll',updResp,{passive:true});fg.addEventListener('scroll',()=>updResp(),{passive:true});

/* response lines: curved connector from each answered line to its answer */
let lraf=0;function drawLinksSoon(){if(!lraf)lraf=requestAnimationFrame(()=>{lraf=0;drawLinks()})}
function drawLinks(){const svg=fg.querySelector('.flinks');if(!svg||!fg.offsetWidth)return;const gr=fg.getBoundingClientRect(),W=fg.scrollWidth,H=fg.scrollHeight;
  svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('viewBox','0 0 '+W+' '+H);let p='';
  fg.querySelectorAll('.fi.reply').forEach(el=>{const r=findItem(el.dataset.id);if(!r)return;(r.it.re||[]).forEach(sid=>{const s=itemEl(sid);if(!s)return;
    const a=s.querySelector('.fx').getBoundingClientRect(),b=el.querySelector('.fdot').getBoundingClientRect(),col=s.closest('.fcol').getBoundingClientRect();
    const x1=Math.min(a.right+4,col.right-4)-gr.left+fg.scrollLeft,y1=a.top+11-gr.top+fg.scrollTop,x2=b.left+4-gr.left+fg.scrollLeft,y2=b.top+12-gr.top+fg.scrollTop,m=(x1+x2)/2;
    p+='<path data-a="'+sid+'" data-b="'+el.dataset.id+'" d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+'C'+m.toFixed(1)+' '+y1.toFixed(1)+' '+m.toFixed(1)+' '+y2.toFixed(1)+' '+x2.toFixed(1)+' '+y2.toFixed(1)+'"/>'})});
  svg.innerHTML=p}
addEventListener('resize',drawLinksSoon);document.fonts&&document.fonts.ready.then(drawLinksSoon);
function lightLinks(id){fg.querySelectorAll('.lit').forEach(e=>e.classList.remove('lit'));if(!id)return;const r=findItem(id);if(!r)return;const ids=new Set([id,...(r.it.re||[])]);eachItem(it=>{if(it.re&&it.re.includes(id))ids.add(it.id)});
  if(ids.size<2)return;ids.forEach(x=>{const e=itemEl(x);if(e)e.classList.add('lit')});fg.querySelectorAll('.flinks path').forEach(pt=>{if(pt.dataset.a===id||pt.dataset.b===id)pt.classList.add('lit')})}
fg.addEventListener('mouseover',e=>{const fi=e.target.closest('.fi');lightLinks(fi&&fi.dataset.id)});fg.addEventListener('mouseleave',()=>lightLinks(null));

/* text shortcuts: a symbol switches as soon as it is typed; a word switches when a space or punctuation follows it */
const DEF_SC=[['|','↑'],['\\','↓'],['*','★']];
let shortcuts=store.get('shortcuts',null);if(!Array.isArray(shortcuts))shortcuts=DEF_SC.map(x=>x.slice());
const isWordKey=k=>/[\p{L}\p{N}]/u.test(k);let expanding=false;
function expand(x,e){if(expanding||e.inputType!=='insertText'||!e.data)return false;const s=getSelection();if(!s.rangeCount||!s.isCollapsed)return false;
  const off=caretOff(x),t=x.textContent.slice(0,off);
  const rep=(a,b,v)=>{expanding=true;s.removeAllRanges();s.addRange(rangeAt(x,a,b));document.execCommand('insertText',false,v);expanding=false;return true};
  for(const[k,v]of shortcuts){if(k&&!isWordKey(k)&&t.endsWith(k)&&e.data.endsWith(k[k.length-1]))return rep(off-k.length,off,v)}
  if(/^[\s.,;:!?)\]]$/.test(e.data)){const before=t.slice(0,-1);for(const[k,v]of shortcuts){if(!k||!isWordKey(k))continue;
    if(before.endsWith(k)){const ch=before[before.length-k.length-1];if(ch===undefined||/[\s(\[“"]/.test(ch)){rep(off-1-k.length,off-1,v);const q=off-1-k.length+v.length+1;s.removeAllRanges();s.addRange(rangeAt(x,q,q));return true}}}}
  return false}
function renderSc(){$('#scList').innerHTML=shortcuts.map((r,i)=>'<div class="scrow" data-i="'+i+'"><input class="in" data-k="0" value="'+esc(r[0])+'" maxlength="16" aria-label="You type" placeholder="You type"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><input class="in" data-k="1" value="'+esc(r[1])+'" maxlength="60" aria-label="It becomes" placeholder="It becomes"><button class="btn xs ghost" type="button" data-del>Delete</button></div>').join('')||'<p class="sub">No shortcuts yet.</p>'}
$('#scList').addEventListener('input',e=>{const row=e.target.closest('.scrow');if(!row)return;shortcuts[+row.dataset.i][+e.target.dataset.k]=e.target.value;store.set('shortcuts',shortcuts)});
$('#scList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;shortcuts.splice(+b.closest('.scrow').dataset.i,1);store.set('shortcuts',shortcuts);renderSc()});
$('#scAdd').onclick=()=>{shortcuts.push(['','']);store.set('shortcuts',shortcuts);renderSc();const r=$$('#scList .scrow');r[r.length-1].querySelector('input').focus()};
$('#scReset').onclick=e=>{const b=e.currentTarget;if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Sure?';setTimeout(()=>{b.dataset.armed='';b.textContent='Restore defaults'},2500);return}shortcuts=DEF_SC.map(x=>x.slice());store.set('shortcuts',shortcuts);renderSc();b.dataset.armed='';b.textContent='Restore defaults'};
$('#scTry').addEventListener('input',e=>{const x=e.target.closest('.fx');if(x)expand(x,e)});
renderSc();

/* typing in a line */
fg.addEventListener('input',e=>{const x=e.target.closest('.fx');
  if(x){expand(x,e);const r=findItem(x.closest('.fi').dataset.id);if(r){r.it.t=x.textContent;saveFlow();refreshQuotes();drawLinksSoon()}if(sel.size)clearSel();return}
  if(e.target.classList.contains('fsec-name')){const f=findSec(e.target.closest('.fsb').dataset.sec);if(f){f.sec.name=e.target.value;saveFlow()}}});
fg.addEventListener('keydown',e=>{
  if(e.target.classList.contains('fsec-name')&&e.key==='Enter'){e.preventDefault();const cell=e.target.closest('.fsb').querySelector('.fcell');if(cell)newLineIn(cell);return}
  const x=e.target.closest('.fx');if(!x||e.isComposing)return;const id=x.closest('.fi').dataset.id,r=findItem(id);if(!r)return;const s=getSelection(),col=s.isCollapsed;
  if(e.key==='Enter'){e.preventDefault();const a=caretOff(x),b=col?a:caretEnd(x),t=x.textContent;r.it.t=t.slice(0,a);const n=addItemAfter(id,t.slice(b));saveFlow();renderCol(r.col);focusItem(n.it.id,0);return}
  if(e.key==='Tab'){e.preventDefault();if(e.shiftKey){const src=(r.it.re||[])[0];if(src)focusItem(src)}else respondNow(id);return}
  if(e.key==='Escape'){clearSel();x.blur();return}
  if(e.key==='Backspace'&&col&&caretOff(x)===0){const prev=r.arr[r.k-1];if(prev){e.preventDefault();const pos=prev.t.length;prev.t+=x.textContent;removeItem(id,prev.id);saveFlow();renderCol(r.col);focusItem(prev.id,pos)}
    else if(!x.textContent){e.preventDefault();const next=r.arr[r.k+1];removeItem(id);saveFlow();renderCol(r.col);if(next)focusItem(next.id,0)}return}
  if(e.key==='Delete'&&col&&caretOff(x)===x.textContent.length){const next=r.arr[r.k+1];if(next){e.preventDefault();const pos=r.it.t.length;r.it.t+=next.t;removeItem(next.id,id);saveFlow();renderCol(r.col);focusItem(id,pos)}return}
  if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.shiftKey&&col){const up=e.key==='ArrowUp',nb=r.arr[r.k+(up?-1:1)];if(nb&&onEdgeLine(x,up)){e.preventDefault();focusItem(nb.id,up?null:0)}}});
fg.addEventListener('paste',e=>{const x=e.target.closest('.fx');if(!x)return;e.preventDefault();const raw=(e.clipboardData||window.clipboardData).getData('text/plain')||'';
  const lines=raw.replace(/\r/g,'').split('\n').map(l=>l.replace(/^\s*[•\-–]\s+/,'').trimEnd()).filter((l,i)=>l.trim()||i===0);
  if(lines.length<2){document.execCommand('insertText',false,lines[0]||'');return}
  const id=x.closest('.fi').dataset.id,r=findItem(id),a=caretOff(x),b=caretEnd(x),t=x.textContent,tail=t.slice(b);
  r.it.t=t.slice(0,a)+lines[0];let last=id;lines.slice(1).forEach((l,i)=>{const n=addItemAfter(last,l+(i===lines.length-2?tail:''));last=n.it.id});
  saveFlow();renderCol(r.col);focusItem(last,findItem(last).it.t.length-tail.length)});
fg.addEventListener('focusout',e=>{const x=e.target.closest('.fx');if(!x)return;const id=x.closest('.fi').dataset.id;
  setTimeout(()=>{const el=itemEl(id);if(!el||el.contains(document.activeElement))return;const r=findItem(id);if(!r||r.it.t.trim())return;let used=false;eachItem(it=>{if(it.re&&it.re.includes(id))used=true});if(used)return;
    removeItem(id);saveFlow();el.remove();drawLinksSoon()},0)});
fg.addEventListener('focusin',e=>{const fi=e.target.closest('.fi');if(fi)lightLinks(fi.dataset.id)});

/* bullets: click selects a line, Shift-click or drag across bullets selects a block */
let dotDrag=null,downOn=null;
fg.addEventListener('pointerdown',e=>{downOn=e.target;const d=e.target.closest('.fdot');if(!d)return;e.preventDefault();const id=d.closest('.fi').dataset.id;
  if(e.shiftKey&&selAnchor){selectRange(selAnchor,id);return}if(sel.size===1&&sel.has(id)){sel.clear();paintSel();return}
  selAnchor=id;sel.clear();sel.add(id);paintSel();getSelection().removeAllRanges();dotDrag={id}});
addEventListener('pointermove',e=>{if(!dotDrag)return;const el=document.elementFromPoint(e.clientX,e.clientY),fi=el&&el.closest&&el.closest('.fi');if(fi&&fg.contains(fi))selectRange(selAnchor,fi.dataset.id)});
addEventListener('pointerup',()=>{dotDrag=null});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.fdot')&&!e.target.closest('#fResp'))clearSel()},true);
fg.addEventListener('click',e=>{const t=e.target;
  if(t.closest('.fadd'))return addContention(t.closest('.fcol').dataset.col);
  const del=t.closest('.fsec-del');if(del){const f=findSec(del.closest('.fsb').dataset.sec);if(!f)return;
    if(f.sec.items.some(i=>i.t.trim())&&del.dataset.armed!=='1'){del.dataset.armed='1';del.textContent='Remove?';setTimeout(()=>{del.dataset.armed='';del.textContent='×'},2500);return}
    dropRefs(new Set(f.sec.items.map(i=>i.id)));f.secs.splice(f.k,1);saveFlow();renderCol(f.col);return}
  if(downOn!==t)return;
  if(t.classList.contains('fcell'))return newLineIn(t);
  if(t.classList.contains('fbody')){const cells=t.querySelectorAll('.fcell');if(cells.length)newLineIn(cells[cells.length-1])}});

/* toolbar */
$('#sheets').addEventListener('click',e=>{const b=e.target.closest('.sheet-tab');if(!b||b.isContentEditable)return;flow.cur=+b.dataset.i;saveFlow();renderFlow()});
$('#sheets').addEventListener('dblclick',e=>{const b=e.target.closest('.sheet-tab');if(!b)return;b.contentEditable='true';b.focus();document.execCommand('selectAll',false,null);
  b.onkeydown=k=>{if(k.key==='Enter'){k.preventDefault();b.blur()}};b.onblur=()=>{b.contentEditable='false';flow.sheets[+b.dataset.i].name=b.innerText.trim()||'Sheet';saveFlow();renderFlow()}});
$('#addSheet').onclick=()=>{flow.sheets.push(newSheet('Sheet '+(flow.sheets.length+1)));flow.cur=flow.sheets.length-1;saveFlow();renderFlow();toast('Double-click a sheet name to rename it')};
$('#clearFlow').onclick=e=>{const b=e.currentTarget;if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Sure?';setTimeout(()=>{b.dataset.armed='';b.textContent='Clear sheet'},2500);return}sheet().cols={};saveFlow();renderFlow();b.dataset.armed='';b.textContent='Clear sheet'};
function flowText(){return fcols().map(c=>{const out=[c.toUpperCase()];let n=0;colSecs(c).forEach(sec=>{if(sec.named){n++;out.push('['+(sec.name.trim()||'Contention '+n)+']')}
  sec.items.forEach(x=>out.push(isReply(x)?'• ↳ '+x.t+'  (answers: '+quoteOf(x)+')':'• '+x.t))});return out.join('\n')}).join('\n\n')}
$('#copyFlow').onclick=()=>{const t=flowText();navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast('Flow copied'),()=>toast('Copy blocked')):toast('Copy blocked')};
$('#flowFmt').onchange=e=>{flow.fmt=e.target.value;saveFlow();renderFlow()};

/* ---------------- timers ---------------- */
const FMT={ld:{prep:240,sp:[['AC',360],['CX',180],['NC',420],['CX',180],['1AR',240],['NR',360],['2AR',180]]},
  pf:{prep:180,sp:[['Constructive A',240],['Constructive B',240],['Crossfire',180],['Rebuttal A',240],['Rebuttal B',240],['Crossfire',180],['Summary A',180],['Summary B',180],['Grand Crossfire',180],['Final Focus A',120],['Final Focus B',120]]}};
const fmtT=s=>{const n=s<0,a=Math.abs(Math.round(s));return(n?'+':'')+Math.floor(a/60)+':'+String(a%60).padStart(2,'0')};
let T={fmt:'pf',i:0,total:240,left:240,run:false,last:0},prep={A:180,N:180,run:null};const CIRC=527.8;let actx;
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,actx.currentTime);g.gain.exponentialRampToValueAtTime(.25,actx.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+.6);o.connect(g).connect(actx.destination);o.start();o.stop(actx.currentTime+.65)}catch(e){}}
function drawT(){$('#tRead').textContent=fmtT(T.left);$('#tName').textContent=FMT[T.fmt].sp[T.i][0];$('#dialBar').style.strokeDashoffset=CIRC*(1-Math.max(0,T.left)/T.total);
  const d=$('#dial');d.classList.toggle('warn',T.left<=30&&T.left>0);d.classList.toggle('over',T.left<=0);$('#tGo').textContent=T.run?'Pause':'Start';
  $('#prepA b').textContent=fmtT(prep.A);$('#prepN b').textContent=fmtT(prep.N);$('#prepA').classList.toggle('run',prep.run==='A');$('#prepN').classList.toggle('run',prep.run==='N');
  const m=$('#mTimer');if(!m.hidden){$('#mtRead').textContent=fmtT(T.left);$('#mtName').textContent=FMT[T.fmt].sp[T.i][0];$('#mtGo').textContent=T.run?'Pause':'Start';
    $('#mtBar').style.width=(Math.max(0,T.left)/T.total*100)+'%';m.classList.toggle('warn',T.left<=30&&T.left>0);m.classList.toggle('over',T.left<=0);
    $('#mtA b').textContent=fmtT(prep.A);$('#mtN b').textContent=fmtT(prep.N);$('#mtA').classList.toggle('run',prep.run==='A');$('#mtN').classList.toggle('run',prep.run==='N');
    const pf=T.fmt==='pf';$('#mtA span').textContent=pf?'A prep':'Aff prep';$('#mtN span').textContent=pf?'B prep':'Neg prep'}}
function setFmt(f){T.fmt=f;T.i=0;T.total=T.left=FMT[f].sp[0][1];T.run=false;prep={A:FMT[f].prep,N:FMT[f].prep,run:null};
  $('#speeches').innerHTML=FMT[f].sp.map((s,i)=>'<button class="sp" type="button" data-i="'+i+'" aria-pressed="'+(i===0)+'">'+esc(s[0])+'<small>'+fmtT(s[1])+'</small></button>').join('');drawT()}
$('#tFmt').onchange=e=>setFmt(e.target.value);
function pickSpeech(i){const n=FMT[T.fmt].sp.length;T.i=(i+n)%n;T.total=T.left=FMT[T.fmt].sp[T.i][1];T.run=false;$$('.sp').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i===T.i));drawT()}
$('#speeches').addEventListener('click',e=>{const b=e.target.closest('.sp');if(b)pickSpeech(+b.dataset.i)});
const goT=()=>{T.run=!T.run;T.last=performance.now();drawT()},resetT=()=>{T.run=false;T.left=T.total;drawT()},prepT=k=>{prep.run=prep.run===k?null:k;T.last=performance.now();drawT()};
$('#tGo').onclick=goT;$('#tReset').onclick=resetT;
$('#tPlus').onclick=()=>{T.left+=10;drawT()};$('#tMinus').onclick=()=>{T.left=Math.max(0,T.left-10);drawT()};
$('#prepA').onclick=()=>prepT('A');$('#prepN').onclick=()=>prepT('N');
/* floating timer: drag it anywhere (over the flow, for example). It runs the same clock as the Tools page. */
const mt=$('#mTimer');
function placeMt(x,y){const w=mt.offsetWidth||230,h=mt.offsetHeight||190;x=Math.max(8,Math.min(innerWidth-w-8,x));y=Math.max(8,Math.min(innerHeight-h-8,y));mt.style.left=x+'px';mt.style.top=y+'px';return{x,y}}
function showMt(on,at){mt.hidden=!on;store.set('timerOn',on);$('#flowTimer').setAttribute('aria-pressed',on);if(!on)return;drawT();const p=at||store.get('timerPos',{x:innerWidth-262,y:96});store.set('timerPos',placeMt(p.x,p.y))}
function dragMt(e,dx,dy){const id=e.pointerId;mt.setPointerCapture&&mt.setPointerCapture(id);mt.classList.add('drag');
  const mv=ev=>{if(ev.pointerId===id)placeMt(ev.clientX-dx,ev.clientY-dy)},up=ev=>{if(ev.pointerId!==id)return;mt.classList.remove('drag');removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);store.set('timerPos',{x:parseFloat(mt.style.left),y:parseFloat(mt.style.top)})};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)}
$('#mtGrip').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();const r=mt.getBoundingClientRect();dragMt(e,e.clientX-r.left,e.clientY-r.top)});
$('#mtClose').onclick=()=>showMt(false);$('#mtGo').onclick=goT;$('#mtReset').onclick=resetT;$('#mtPrev').onclick=()=>pickSpeech(T.i-1);$('#mtNext').onclick=()=>pickSpeech(T.i+1);
$('#mtA').onclick=()=>prepT('A');$('#mtN').onclick=()=>prepT('N');
$('#flowTimer').onclick=()=>showMt(mt.hidden);$('#popTimer').onclick=()=>{showMt(true);toast('Drag the timer by its top bar. It stays on screen on every page.')};
addEventListener('resize',()=>{if(!mt.hidden)placeMt(parseFloat(mt.style.left),parseFloat(mt.style.top))});
/* drag the big dial on the Tools page to pull the timer out */
$('#dial').addEventListener('pointerdown',e=>{if(e.button)return;const x0=e.clientX,y0=e.clientY,id=e.pointerId;
  const mv=ev=>{if(ev.pointerId!==id||Math.hypot(ev.clientX-x0,ev.clientY-y0)<10)return;done();e.preventDefault();showMt(true,{x:ev.clientX-115,y:ev.clientY-20});dragMt(ev,115,20)},
    done=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',done)};addEventListener('pointermove',mv);addEventListener('pointerup',done)});
$('#dial').addEventListener('dragstart',e=>e.preventDefault());
setInterval(()=>{const now=performance.now(),dt=(now-(T.last||now))/1000;T.last=now;let ch=false;
  if(T.run){const was=T.left;T.left-=dt;if(was>0&&T.left<=0)beep();ch=true}
  if(prep.run){const k=prep.run;prep[k]=Math.max(0,prep[k]-dt);if(prep[k]===0){prep.run=null;beep()}ch=true}if(ch)drawT()},200);
setFmt('pf');if(store.get('timerOn',false))showMt(true);

/* ---------------- break calculator ---------------- */
function binom(n,k){let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r}
function breakCalc(){const N=Math.max(2,+$('#bcN').value||0),R=Math.min(12,Math.max(1,+$('#bcR').value||1)),B=+$('#bcB').value;let cum=0,rows=[],mx=0;
  for(let w=R;w>=0;w--){const c=N*binom(R,w)/Math.pow(2,R);mx=Math.max(mx,c);const before=cum;cum+=c;let s,lab;
    if(cum<=B+.0001){s='ok';lab='clears'}else if(before<B){s='bub';lab=Math.round(B-before)+' of '+Math.round(c)+' break'}else{s='out';lab='out'}rows.push({w,l:R-w,c,s,lab})}
  $('#bcBars').innerHTML=rows.map(r=>'<div class="brow"><span class="rec">'+r.w+'-'+r.l+'</span><div class="trk"><div class="fill '+r.s+'" style="width:'+Math.max(4,r.c/mx*100)+'%">'+r.c.toFixed(1)+'</div></div><span class="lab">'+r.lab+'</span></div>').join('')}
['bcN','bcR','bcB'].forEach(i=>$('#'+i).addEventListener('input',breakCalc));breakCalc();

/* ---------------- boot ---------------- */
applyRoute();FX.tilt();FX.stage();FX.viz();FX.reveal();
})();
