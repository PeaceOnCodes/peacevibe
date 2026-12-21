const fs=require('fs'),path=require('path'),assert=require('assert'),profile=fs.mkdtempSync(path.join(require('os').tmpdir(),'BorrowAudit-'));
const proc=require('child_process').spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-background-networking','--disable-extensions','--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-pipe'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
let errors=0;let id=0,s,buf='',jobs={};proc.stdio[4].setEncoding('utf8').on('data',d=>{buf+=d;let a=buf.split('\0');buf=a.pop();for(let x of a){let m=JSON.parse(x);if(m.id)jobs[m.id](m);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'){errors++;console.log(m.params.args)}if(m.method==='Runtime.exceptionThrown'){errors++;console.log(m.params.exceptionDetails.exception?.description)}}});
function send(method,params={},sessionId=s){return new Promise((resolve,reject)=>{jobs[++id]=m=>m.error?reject(m.error):resolve(m.result);proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')})}
const wait=n=>new Promise(r=>setTimeout(r,n));
async function E(expression){let a=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(a.exceptionDetails)throw Error(a.exceptionDetails.exception.description);return a.result.value}
async function load(){await wait(250);for(let j=0;j<40;j++){if(await E("!!document.querySelector('main h1')"))return;await wait(100)}throw Error('load failed')}
let timeout=setTimeout(()=>{console.log('timeout');process.exitCode=1;proc.kill()},115000);
(async()=>{let {targetId}=await send('Target.createTarget',{url:'about:blank'});s=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;await send('Runtime.enable');await send('Page.navigate',{url:require('url').pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href});await load();
const run=async f=>console.log(await E('('+f.toString()+')()'));
const size=async width=>{await send('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:false});await wait(45)};
const shot=async name=>{if(!process.env.TEMP)return;await wait(620);fs.writeFileSync(path.join(process.env.TEMP,'BB-review-'+name+'.png'),Buffer.from((await send('Page.captureScreenshot')).data,'base64'))};
await E("chooseTheme('liquid')");
for(let w of [320,375,390,768,1024,1366,1440,1920]){
  await size(w);await E("go('Dashboard')");await shot(w);
  await run(()=>{let bad=[];for(let p of [...Object.keys(nav),'Profile']){
    go(p);if(document.documentElement.scrollWidth>innerWidth)bad.push(p);
    for(let el of document.querySelectorAll("button:not(aside *),.toolbar,.item,.sectionhead,.record,.actions"))if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)bad.push(p+':'+el.className+' '+el.innerText.slice(0,12));
  }
  if(narrow.matches){$("header .mobile").click();if(!$("main").inert||!$("aside").contains(document.activeElement))throw Error("drawer");$("aside .mobile").click()}
  edit();if(modal.scrollWidth>modal.clientWidth+2)bad.push("form");closeModal();
  if(bad.length)throw Error(innerWidth+" "+bad.join(","));
  return [innerWidth,"layout passed"]})
}
await size(1366);
await E("go('Dashboard')");
await wait(500);
const point=await E("(()=>{const r=document.querySelector('.stats button').getBoundingClientRect();return {x:r.left+r.width*.67,y:r.top+r.height*.55}})()");
await send("Input.dispatchMouseEvent",{type:"mouseMoved",...point});
await wait(180);
console.log("Glass checks",await E("({lens:document.querySelector('header').classList.contains('lens'),pointer:!!document.querySelector('.reflecting'),fine:matchMedia('(any-pointer:fine)').matches})"));
assert(await E("!matchMedia('(any-hover:hover) and (any-pointer:fine)').matches || reduced.matches || !!document.querySelector('.stats .reflecting')"));
await shot("glass");
await E("edit();Promise.allSettled(modal.getAnimations().map(a=>a.finished)).then(()=>true)");
await E("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))");
await run(()=>{
  const d=document.querySelector("dialog");
  d.querySelector('[title="Close"]').click();
  const fade=d.getAnimations().find(a=>a.transitionProperty==="opacity");
  if(d.open||!fade||fade.effect.getTiming().duration!==140)throw Error("Dialog fade "+JSON.stringify([d.open,fade?.effect.getTiming().duration,getComputedStyle(d).transition,getComputedStyle(d).opacity]));
  if(d.getAnimations().some(a=>a.transitionProperty==="transform"))throw Error("Unexpected closing motion");
  edit();return "140ms opacity exit with immediate reopen";
});
await wait(330);
assert(await E("modal.open && !!modal.querySelector('form')"));
await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
await wait(260);assert(await E("!modal.open && !modal.firstElementChild"));
await E("document.querySelector('header .theme').click()");await wait(300);
assert(await E("document.querySelector('.looks:popover-open').hidePopover();document.querySelector('header .looks').getAnimations().some(a=>a.transitionProperty==='opacity')"));
await wait(200);
await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-transparency",value:"reduce"}]});
await wait(120);
assert(await E("getComputedStyle(document.querySelector('.tide')).display==='none' && getComputedStyle(document.querySelector('header')).backdropFilter==='none'"));
await send("Emulation.setEmulatedMedia",{features:[]});
await E("chooseTheme('dark')");await shot("glassdark");
await E("chooseTheme('light')");
await size(320);await E("edit()");await shot('form');await E("closeModal()");
await size(1366);await E("go('Explore Items')");await shot('market');await E("chooseTheme('dark');go('Analytics')");await shot('dark');await E("go('Dashboard')");
await run(async()=>{
let q=x=>document.querySelector(x),txt=()=>q('main').innerText,check=(b,x)=>{if(!b)throw Error(x+' '+txt().slice(0,300));console.log(x)},click=(t,root=document)=>{let b=[...root.querySelectorAll('button')].find(b=>b.innerText.trim()===t||b.title===t||b.innerText.split('\n').includes(t)||b.innerText.trim().startsWith(t+'\n'));if(!b)throw Error('Missing '+t+' '+root.innerText.slice(0,200));b.click()},d=t=>click(t,q('dialog')),field=(n,v)=>{let a=q('[name='+n+']');a.value=v;a.dispatchEvent(new Event('input'))},userSwitch=n=>{click('Switch user');d(n)},addItem=n=>{click('List an item');field('name',n);field('cat','Electronics');d('List item')},cardFor=n=>[...document.querySelectorAll('article')].find(a=>a.innerText.includes(n)),A='Judge A',B='Judge B',C='Judge C',X='Test Calculator',Y='Quartz 625';
for(let n of [C,B,A]){click('Switch user');d('Add user');field('name',n);d('Create user')}
click('List an item');d('List item');check(q('dialog').open&&q('form').matches(':invalid'),'validation');closeModal();
addItem(X);click('Explore Items');check(cardFor(X),'1 add');let a=q('[type=search]');a.value='calc';a.dispatchEvent(new Event('input'));let cat=q('select');for(let c of ['Books','Electronics']){cat.value=c;cat.dispatchEvent(new Event('change'));check(!!cardFor(X)===(c==='Electronics'),'2 '+c)}
let request=(n,k)=>{click('Explore Items');click('Request to borrow',cardFor(n));field('due',day(k));d('Send request');check(cardFor(n).innerText.includes('Request pending'),'pending')},approve=n=>click('Approve',[...document.querySelectorAll('.incoming')].find(r=>r.innerText.includes(n)));
userSwitch(B);request(X,4);userSwitch(A);approve(X);click('Explore Items');check(inventory()[1][1]===5,'analytics approval');check(cardFor(X).innerText.includes('Lent out'),'4 lent');userSwitch(C);click('Explore Items');cardFor(X).querySelector('button').click();check(!q('dialog').innerText.includes('Request to borrow'),'5 blocked');d('Join waitlist');q('[type=checkbox]').click();check(!cardFor(X),'available filter');userSwitch(B);click('My Stuff');click('Borrowed',q('.tabs'));check(txt().includes(X),'6 borrowed');
userSwitch(A);addItem(Y);userSwitch(B);request(Y,-1);userSwitch(A);approve(Y);for(let n of [A,B]){userSwitch(n);click('My Stuff');click('Overdue',q('.tabs'));check(txt().includes(Y)&&!txt().includes(X),'7 '+n)}
userSwitch(A);click('My Listings');click('Mark returned',cardFor(X));d('Confirm return');check(inventory()[1][1]===4&&inventory()[2][1]===2,'analytics returned');check(cardFor(X).innerText.includes('Available'),'8 available');userSwitch(B);click('My Stuff');click('Borrowed',q('.tabs'));check(!txt().includes(X)&&reliability(me()).score===100,'8 removed and trust');userSwitch(C);click('Notifications');check(txt().includes(X+' is available again'),'waitlist');userSwitch(A);click('My Listings');click('Edit',cardFor(X));field('name','Revised 738');d('Save changes');return '1-8 + waitlist pass'
});
await send('Page.reload');await load();await run(()=>{go('My Listings');let a=document.querySelector('article');if(!a.parentElement.innerText.includes('Revised 738'))throw Error('edit');document.querySelectorAll('article').forEach(x=>{if(x.innerText.includes('Revised 738'))x.querySelector('[title="Delete item"]').click()});document.querySelector('dialog .delete').click();return '9 edit persisted, delete clicked'});
await send('Page.reload');await load();await run(()=>{go('Explore Items');if(!dark()||db.users.length!==9||inventory()[0][1]!==11||document.querySelector('main').innerText.includes('Revised 738')||user(me()).name!=='Judge A')throw Error('persistence');go('My Stuff','Overdue');if(!document.querySelector('main').innerText.includes('Quartz 625'))throw Error('overdue');return '9-10 pass'});
await run(async()=>{
  const verify=(ok,why)=>{if(!ok)throw Error(why)};
  document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true}));
  const input=$("#find");input.value="Quartz";input.dispatchEvent(new Event("input"));
  input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}));verify($(".detail").innerText.includes("Quartz"),"search");closeModal();
  edit();const form=$("form"),name="<&'"+'x'.repeat(61);form.elements.namedItem("name").value=name;form.elements.cat.value="Tools";
  $("dialog .theme").click();
  verify($("dialog .looks:popover-open"),"theme popover");
  $("dialog [data-choice=light]").click();verify(modal.open&&form.elements.namedItem("name").value===name,"theme draft");
  const canvas=document.createElement("canvas");canvas.width=900;canvas.height=450;
  const blob=await new Promise(r=>canvas.toBlob(r));
  const dt=new DataTransfer();dt.items.add(new File([blob],"test.png",{type:"image/png"}));
  const file=$("input[type=file]");file.files=dt.files;file.dispatchEvent(new Event("change"));
  for(let i=0;i<100&&!$("#preview img");i++)await new Promise(r=>setTimeout(r,20));
  verify($("#preview img"),"photo preview");form.requestSubmit();
  const x=db.items[0];verify(x.name===name&&x.photo.startsWith("data:image/jpeg"),"image save");
  edit(x.id);$("#preview button").click();$("form").requestSubmit();verify(!item(x.id).photo,"remove photo");
  edit(x.id);const drop=$(".drop"),transfer=new DataTransfer();
  transfer.items.add(new File([blob],"dropped.png",{type:"image/png"}));
  verify(transfer.files.length===1,"drop fixture");
  drop.dispatchEvent(new DragEvent("drop",{dataTransfer:transfer,bubbles:true,cancelable:true}));
  for(let i=0;i<100&&!$("#preview img");i++)await new Promise(r=>setTimeout(r,20));
  verify($("#preview img"),"drop");closeModal();
  go("My Listings");verify($("article h3").textContent===name,"escaping");
  const select=n=>change(()=>db.me=db.users.find(u=>u.name==="Judge "+n).id);
  select("B");edit(x.id);verify(!modal.open,"edit owner");
  change(()=>submitRequest(x.id,day(),""));let r=db.requests[0];change(()=>decide(r.id,"Cancelled"));verify(r.state==="Cancelled","cancel");
  change(()=>submitRequest(x.id,day(),""));r=db.requests[0];select("A");change(()=>decide(r.id,"Declined"));verify(r.state==="Declined","decline");
  select("B");change(()=>submitRequest(x.id,day(),""));r=db.requests[0];select("C");change(()=>submitRequest(x.id,day(1),""));const second=db.requests[0];select("A");change(()=>decide(r.id,"Approved"));verify(!late(r)&&second.state==="Declined","competition");
  verify(!deadlines(loans()).includes("NaN"),"deadline");
  for(const fn of [()=>decide(r.id,"Approved"),()=>submitRequest(x.id,day(),"")]){let blocked=false;try{fn()}catch{blocked=true}verify(blocked,"transition")}
  select("B");readNotes();verify(!notifications().some(unseen),"read");
  verify(reliability(me()).score===100,"score");
  const overdue=loan(db.items.find(i=>i.name==="Quartz 625").id);
  select("A");change(()=>giveBack(overdue.id));select("B");
  verify(reliability(me()).score===50&&!notifications().some(n=>n.sub&&n.target===overdue.id),"trust after late return");
  readNotes();
  return "Search, theme draft, upload, removal, long name, owner, cancellation, decline, competing approval, today, notes passed"
});
await send('Page.reload');await load();
assert(await E("!dark() && !notifications().some(unseen) && user(me()).name==='Judge B'"));
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await wait(100);assert(await E("reduced.matches"),'Edge motion preference');assert(await E("go('Analytics');!$('main').getAnimations().length"),'Reduced animation');
await run(()=>{
  const check=(v,n)=>{if(!v)throw Error(n)};
  go("My Listings");edit();
  const f=$("form"),cat=f.elements.cat,custom=f.elements.custom;
  f.elements.namedItem("name").value="Studio Mic";cat.value="Other";cat.dispatchEvent(new Event("change"));
  check(!custom.disabled&&custom===document.activeElement,"visible custom field");
  custom.value="   ";custom.dispatchEvent(new Event("input"));check(!f.checkValidity(),"no spaces");
  const label="Audio & FX <Mix>";
  custom.value=label;custom.dispatchEvent(new Event("input"));f.requestSubmit();
  const x=db.items[0];check(x.cat===label&&$("article small").textContent===label,"custom label saved");
  go("Explore Items");const sel=$(".toolbar select");sel.value=label;sel.dispatchEvent(new Event("change"));
  check(document.querySelectorAll("article").length===1&&$("article h3").textContent==="Studio Mic","custom filter");
  go("Analytics");check($("main").innerText.includes(label),"category analytics");
  edit(x.id);check($("form").elements.custom.value===label,"edit category");
  $("form").elements.custom.value="Acoustic Gear";$("form").requestSubmit();
  go("Explore Items");query="acoustic gear";results();check($("article h3").textContent==="Studio Mic","category search");
  for(const key of ["orange","peace","dark","light","liquid"]){
    $("header .theme").click();check($("header .looks:popover-open"),"header picker");
    document.querySelector("header [data-choice="+key+"]").click();check(activeTheme()===key,"theme "+key);
  }
  return "Custom category creation, validation, escaping, edit, filter, search, analytics and five theme choices passed"
});
await send('Page.reload');await load();assert(await E("activeTheme()==='liquid' && db.items[0].cat==='Acoustic Gear'"));
await E("chooseTheme('peace')");await shot("peace");await E("chooseTheme('orange');document.querySelector('header .theme').click()");await shot("orange");
assert.equal(errors,0);console.log("No script exceptions");
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{clearTimeout(timeout);s=undefined;await send('Browser.close').catch(()=>{})})