// Additional Lucide paths, bundled locally under Lucide-LICENSE.txt.
Object.assign(icons, {
  Sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  Moon:'<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  ChartNoAxesColumn:'<path d="M5 21v-6M12 21V3M19 21V9"/>'
});
const themeKey = "borrowboard.theme";
const themes = {
  light:"Light", dark:"Dark", orange:"Gradient Orange", peace:"Professional Peace", liquid:"Liquid Glass"
};
const activeTheme=()=>document.documentElement.dataset.theme||"light";
try {
  const saved=localStorage.getItem(themeKey);
  if(Object.hasOwn(themes,saved))document.documentElement.dataset.theme=saved;
} catch {}
function allCategories(){
  return [...new Set([...categories,...listings().map(i=>i.cat)])];
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 1100px)");
const dark = () => document.documentElement.dataset.theme==="dark";
icons.Palette='<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/>';
function themeButton(){
  const id="looks-"+uid();
  return `<button type="button" class="icon theme" aria-label="Choose theme" title="Choose theme" popovertarget="${id}">${ico("Palette",20)}</button>
  <div class="looks" id="${id}" popover="auto" role="group" aria-label="Appearance" onbeforetoggle="placeThemes(event,this)">
    <h3>Appearance</h3>
    ${Object.entries(themes).map(([key,title])=>`<button type="button" data-choice="${key}" aria-pressed="${activeTheme()===key}" onclick="chooseTheme('${key}')"><span class="sample ${key}">${key==="dark"||key==="light"?ico(key==="dark"?"Moon":"Sun",16):""}</span>${title}${ico("Check",17)}</button>`).join("")}
  </div>`;
}
function placeThemes(e,menu){
  if(e.newState!=="open")return;
  const rect=menu.previousElementSibling.getBoundingClientRect();
  menu.style.right=Math.max(10,Math.min(innerWidth-260,innerWidth-rect.right))+"px";
  menu.style.top=Math.max(8,Math.min(innerHeight-314,rect.bottom+8))+"px";
}
function chooseTheme(key){
  if(!Object.hasOwn(themes,key))return;
  document.documentElement.dataset.theme=key;
  try {localStorage.setItem(themeKey,key)} catch {toast("Theme changed for this session only.",true)}
  document.querySelectorAll("[data-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.choice===key)));
  document.querySelector(".looks:popover-open")?.hidePopover();
  const trigger=$(modal.open?"dialog .theme":"header .theme");
  trigger.focus({preventScroll:true});
  motion(trigger.firstElementChild,[{transform:"rotate(-22deg) scale(.8)"},{transform:"none"}],300);
}
function motion(el,frames,duration=240,delay=0){
  if(el && !reduced.matches) return el.animate(frames,{duration,delay,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"});
}
reduced.addEventListener("change",()=>{
  if(reduced.matches)document.getAnimations().forEach(animation=>animation.finish());
});

// Only the background is refracted. Text and controls stay on their own layer.
function installGlass() {
  const bar=document.querySelector("header"), image=document.getElementById("rim-map");
  const quiet=matchMedia("(prefers-reduced-transparency: reduce), (forced-colors: active)");
  const fine=matchMedia("(any-hover: hover) and (any-pointer: fine)");
  let lastSize="", resizeFrame;
  function updateLens(){
    if(innerWidth<=740){
      bar.classList.remove("lens");
      lastSize="";
      return;
    }
    if(quiet.matches || !image || !CSS.supports("backdrop-filter","url(#rim-bend) blur(8px)"))return;
    const w=bar.clientWidth,h=bar.clientHeight;
    if(!w||!h||lastSize===w+"x"+h)return;
    lastSize=w+"x"+h;
    const canvas=document.createElement("canvas");
    canvas.width=w;canvas.height=h;
    const context=canvas.getContext("2d");
    if(!context)return;
    const map=context.createImageData(w,h);
    // Distance to a rounded rectangle, with a curved 9px rim and a flat centre.
    const radius=Math.min(h/2,parseFloat(getComputedStyle(bar).borderRadius));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=x+.5-w/2,dy=y+.5-h/2;
      const nx=Math.max(0,Math.abs(dx)-w/2+radius);
      const ny=Math.max(0,Math.abs(dy)-h/2+radius);
      const length=Math.hypot(nx,ny);
      const t=Math.max(0,Math.min(1,(radius-length)/9));
      const bend=length?96*(1-t)**2/length:0;
      const i=4*(y*w+x);
      map.data[i]=128-Math.sign(dx)*nx*bend;
      map.data[i+1]=128-Math.sign(dy)*ny*bend;
      map.data[i+3]=255;
    }
    context.putImageData(map,0,0);
    image.setAttribute("href",canvas.toDataURL());
    bar.classList.add("lens");
  }
  if("ResizeObserver" in window){
    new ResizeObserver(()=>{
      cancelAnimationFrame(resizeFrame);
      resizeFrame=requestAnimationFrame(updateLens);
    }).observe(bar);
    quiet.addEventListener("change",updateLens);
  }
  let target,frame,x,y;
  function reset(){
    cancelAnimationFrame(frame);frame=0;
    if(target)target.classList.remove("reflecting");
    target=null;
  }
  function paint(){
    frame=0;
    if(!target?.isConnected)return reset();
    const r=target.getBoundingClientRect();
    target.style.setProperty("--shine-x",Math.round(x-r.left)+"px");
    target.style.setProperty("--shine-y",Math.round(y-r.top)+"px");
    target.classList.add("reflecting");
  }
  document.addEventListener("pointermove",e=>{
    if(e.pointerType==="touch"||!fine.matches||quiet.matches||reduced.matches)return;
    const surface=e.target.closest(".stats button,.primary,nav button,.brand b,header,.toolbar");
    if(surface!==target){reset();target=surface}
    if(!target)return;
    x=e.clientX;y=e.clientY;
    if(!frame)frame=requestAnimationFrame(paint);
  },{passive:true});
  document.addEventListener("pointerleave",reset);
  window.addEventListener("blur",reset);
  window.addEventListener("scroll",reset,{passive:true});
  for(const media of [fine,quiet,reduced])media.addEventListener("change",reset);
}
installGlass();

function enterPage(){
  $("main").getAnimations().forEach(animation=>animation.cancel());
  if(reduced.matches)return;
  document.querySelectorAll(".ring circle[pathLength]").forEach(el=>{
    const [length,gap]=el.getAttribute("stroke-dasharray").split(" ");
    motion(el,[{strokeDasharray:"0 100"},{strokeDasharray:length+" "+gap}],700);
  });
  document.querySelectorAll(".grid article,.record,.activity,.deadline").forEach((el,i)=>{
    if(i<10)motion(el,[{opacity:0,transform:"translateY(9px)"},{opacity:1,transform:"none"}],300,28*i);
  });
  const lift=[{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}];
  motion($("main"),lift,250);
  document.querySelectorAll(".stats button").forEach((b,i)=>{
    motion(b,lift,260,i*45);
    const label=b.querySelector("strong"), end=Number(label.textContent), start=performance.now();
    b.setAttribute("aria-label",b.innerText.trim().replace(/\s+/g," "));
    function tick(t){
      if(!label.isConnected)return;
      if(reduced.matches){label.textContent=end;return}
      const p=Math.min(1,Math.max(0,(t-start)/560));
      label.textContent=Math.round(end*(1-(1-p)**3));
      if(p<1)requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  document.querySelectorAll(".meter i,.ring svg").forEach(el=>motion(el,[{opacity:0,transform:el.matches("i")?"scaleX(0)":"scale(.92)"},{opacity:1,transform:"none"}],450));
}
function palette(){
  show("Quick search",`<div class="search">${ico("Search")}<input id="find" type="search" aria-label="Search items and pages" placeholder="Search items, owners or pages" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="matches" aria-autocomplete="list"></div>
  <label class="check"><input type="checkbox" id="free">Available now</label><div role="listbox" id="matches"></div><small>Up and down to browse · Enter to open · Esc to close</small>`);
  const input=$("#find"),list=$("#matches");
  let idx;
  function mark(n){
    const rows=[...list.querySelectorAll("button")];
    if(!rows.length){input.removeAttribute("aria-activedescendant");return}
    idx=(n+rows.length)%rows.length;
    rows.forEach((b,i)=>b.setAttribute("aria-selected",i===idx));
    input.setAttribute("aria-activedescendant",rows[idx].id);
    rows[idx].scrollIntoView({block:"nearest"});
  }
  function find(){
    const q=input.value.toLowerCase().trim(),free=$("#free").checked;
    const pages=free?[]:[...Object.keys(nav),"Profile"].filter(p=>p.toLowerCase().includes(q));
    const items=listings().filter(i=>(!free||!loan(i.id))&&[i.name,i.cat,user(i.owner).name,status(i)].some(t=>t.toLowerCase().includes(q)));
    list.innerHTML=(items.length?'<small>Items</small>'+items.map(i=>`<button class="notice" onclick="details('${i.id}')">${pic(i)}<span>${h(i.name)}<small>${h(user(i.owner).name)}</small></span>${badge(status(i))}</button>`).join(""):"")+
      (pages.length?'<small>Pages</small>'+pages.map(p=>btn(p,`go('${p}')`,"notice",nav[p]||"UserRound")).join(""):"")||empty("No matches","Try a different item or owner.");
    // Put matching destinations within reach even with a full catalogue.
    if(pages.length && !q)list.prepend(...[...list.children].slice(-pages.length-1));
    list.querySelectorAll("button").forEach((b,i)=>{b.id="match"+i;b.setAttribute("role","option");b.tabIndex=-1});
    mark(0);
  }
  input.oninput=$("#free").onchange=find;
  input.onkeydown=e=>{
    if(["ArrowDown","ArrowUp","Enter"].includes(e.key)){
      e.preventDefault();
      if(e.key==="Enter")list.querySelector('[aria-selected=true]')?.click();
      else mark(idx+(e.key==="ArrowDown"?1:-1));
    }
  };
  find();input.focus();
}
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&!modal.open&&!document.body.classList.contains("open")&&!e.target.closest("input,select,textarea,form,[contenteditable]")){
    e.preventDefault();palette();
  }
});
function deadlines(list){
  const soon=list.filter(r=>active(r)&&Number.isFinite(delta(r.due))&&delta(r.due)<=3);
  return section("Smart deadlines",link("All loans","My Stuff","Active"),soon.length?'<div class="deadlines">'+soon.map(r=>{
    const d=delta(r.due),span=d-delta(r.start),i=item(r.item);
    const progress=span>0&&Number.isFinite(span)?Math.max(0,Math.min(100,100*(span-d)/span)):null;
    const group=d<0?"Overdue":d===0?"Due today":d===1?"Due tomorrow":"Due soon";
    return `<button class="deadline" onclick="details('${i.id}')"><span class="${d<0?"danger":d===0?"warn":"neutral"}">${ico(d<0?"CircleAlert":"Clock",16)} ${group}</span><b>${h(i.name)}</b><small>${pretty(r.due)} · ${d===0?"Today":relative(r.due)}</small>${progress===null?"":meter(progress)}</button>`;
  }).join("")+"</div>":empty("No upcoming deadlines","Loans due within three days will appear here."));
}
const meter=p=>`<span class="meter"><i style="width:${p}%"></i></span>`;
function donut(parts,value,caption){
  const total=parts.reduce((s,[,n])=>s+n,0);
  let offset=0;
  const arcs=parts.map(([name,n,color])=>{
    if(!n)return "";
    const amount=n/total*100;
    const arc=`<circle tabindex="0" role="img" aria-label="${name} ${n}" cx="60" cy="60" r="51" pathLength="100" stroke="var(--${color})" stroke-dasharray="${amount} ${100-amount}" stroke-dashoffset="-${offset}"><title>${name} · ${n}</title></circle>`;
    offset+=amount;return arc;
  }).join("");
  return `<div class="ring"><svg viewBox="0 0 120 120" fill="none" stroke-width="12" aria-label="${caption}"><circle cx="60" cy="60" r="51" stroke="var(--line)"/>${arcs}</svg><strong>${value}<small>${caption}</small></strong></div>`;
}
function ranking(){
  const counts=new Map();
  for(const r of db.requests)if(r.start) counts.set(r.item,(counts.get(r.item)||0)+1);
  const top=listings().filter(i=>counts.has(i.id)).sort((a,b)=>counts.get(b.id)-counts.get(a.id)).slice(0,5);
  return section("Most borrowed items","",top.map((i,j)=>`<button class="rank" onclick="details('${i.id}')"><small>#${j+1}</small>${pic(i)}<span>${h(i.name)}${meter(counts.get(i.id)*100/counts.get(top[0].id))}</span><b>${counts.get(i.id)}×</b></button>`).join("")||empty("No loans yet","Rankings appear after the first approval."));
}
function inventory(){
  const items=listings(),out=items.map(i=>loan(i.id)).filter(Boolean),over=out.filter(late).length;
  return [["Available",items.length-out.length,"success"],["Lent out",out.length-over,"info"],["Overdue",over,"error"]];
}
function analytics(){
  const items=listings(),parts=inventory(),recent=db.requests.filter(r=>r.start).sort((a,b)=>b.start.localeCompare(a.start)).slice(0,5);
  const title=heading("Analytics","Campus inventory and borrowing history across all users.",link("Explore items","Explore Items"));
  const mix=items.length?`<div class="metrics">${donut(parts,items.length,"Listings")}<div>${parts.map(([name,n,color])=>`<p><i style="background:var(--${color})"></i>${name}<b>${n}</b></p>`).join("")}</div></div>`:empty("No listings","List an item to start tracking inventory.",add());
  const cats=allCategories().map(c=>[c,items.filter(i=>i.cat===c).length]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]);
  return title+'<div class="reports">'+section("Inventory status","",mix)+ranking()+section("Categories","",cats.map(([c,n])=>`<div class="rank"><span>${h(c)}${meter(n*100/items.length)}</span><b>${n}</b></div>`).join("")||empty("No categories in use"))+section("Recent borrowing","",recent.map(r=>`<div class="activity">${ico("ArrowDownLeft")}<span>${h(user(r.by).name)} borrowed ${h(item(r.item).name)}</span><small>${pretty(r.start)}</small></div>`).join("")||empty("No borrowing activity","Approved requests will appear here."))+"</div>";
}
function profile(){
  const u=user(me()),{score,count,timely}=reliability(me());
  const hint="On-time returns divided by completed loans. Returning on the due date counts as on time.";
  return heading(h(u.name),h(u.dept||"Student"),btn("Switch user","switcher()","","Users"))+
  '<div class="reports">'+section("Borrower reliability",link("History","My Stuff","History"),
    `<div class="metrics">${count?donut([["On time",timely,"accent"],["Late",count-timely,"pending"]],score+"%","On time"):"<b>New borrower</b>"}<div><p>Completed<b>${count}</b></p><p>On time<b>${timely}</b></p><p>Active overdue<b>${loans().filter(r=>r.by===me()&&late(r)).length}</b></p></div></div><details class="explain"><summary title="${hint}">${ico("CircleHelp",16)} How reliability works</summary><p>${hint}</p></details>`)+ranking()+"</div>";
}

function openNotice(id){
  const n=notifications().find(x=>x.id===id);
  if(!n)return;
  readNotes(id);
  if(n.route==="Explore Items"){
    go(n.route);
    if(item(n.target)&&!item(n.target).deleted)details(n.target);
    return;
  }
  const r=req(n.target);
  const t=r?(n.route==="Requests"?(r.by===me()?"Outgoing":"Incoming"):(r.returned?"History":"Active")):"";
  go(n.route,t);
  const row=r&&document.getElementById("row-"+r.id);
  if(row){row.scrollIntoView({block:"center"});row.focus({preventScroll:true});}
}
function alerts(){
  tab=tab||"All";
  const rows=notifications().filter(n=>tab==="All"||unseen(n));
  function group(title,entries){
    return entries.length?section(title,"",entries.map(n=>
      `<button class="notice ${unseen(n)?"fresh":""}" onclick="openNotice('${n.id}')"><span class="tile ${n.urgent?"red":n.sub?"amber":"green"}">${ico(n.urgent?"CircleAlert":n.sub?"Clock":n.route==="Requests"?"Inbox":"Bell")}</span><span>${h(n.msg)}<small>${h(n.sub||new Date(n.time).toLocaleString())}</small></span>${ico("ChevronRight")}</button>`).join("")):"";
  }
  return heading("Notifications","Deadlines and updates for your account.",btn("Mark all as read","readNotes()","","CheckCheck"))+
    tabs(["All","Unread"],tab)+(rows.length?group("Deadlines",rows.filter(n=>n.sub))+group("Updates",rows.filter(n=>!n.sub)):empty("All caught up","New requests and reminders will appear here.",link("Explore items","Explore Items")));
}
function drawer(on){
  const opened=document.body.classList.contains("open");
  document.body.classList.toggle("open",on);
  $("main").inert=$("header").inert=on;
  $("aside").inert=narrow.matches&&!on;
  if(on)$("aside .mobile").focus();
  else if(opened)$("header .mobile").focus();
}
narrow.addEventListener("change",()=>drawer(false));
function toast(msg,error=false){
  clearTimeout(timer);
  const el=$("#toast");
  (modal.open?modal:document.body).append(el);
  el.className=error?"failure":"";
  el.innerHTML=ico(error?"CircleAlert":"CircleCheck",20)+"<span>"+h(msg)+"</span>"+ib("X","hideToast()","Dismiss");
  el.hidden=false;
  motion(el,[{opacity:0,translate:"0 12px"},{opacity:1,translate:"0 0"}]);
  if(!error){
    const changed=$("main .record .badge,main .stats .tile,main article .badge");
    motion(changed,[{opacity:.55},{opacity:1}],230);
  }
  motion(el.firstElementChild,[{transform:"scale(.75)"},{transform:"none"}],200);
  timer=setTimeout(hideToast,3600);
}
function hideToast(){
  const el=$("#toast");
  clearTimeout(timer);
  const a=motion(el,[{opacity:1},{opacity:0}],150);
  if(a)a.onfinish=()=>{if(el.getAnimations().length===0)el.hidden=true};
  else el.hidden=true;
}
function dismiss(){
  closeModal();
}
function bindValidation(form){
  form.querySelectorAll("[required]").forEach(el=>{
    const msg=document.createElement("small");
    msg.className="danger";msg.role="alert";msg.hidden=true;
    el.after(msg);
    el.oninvalid=()=>{
      msg.hidden=false;
      msg.textContent=el.validity.patternMismatch?"Enter a value other than spaces.":el.validationMessage;
    };
    el.addEventListener("input",()=>msg.hidden=true);
  });
}
function bindDrop(form,input,savePhoto){
  const drop=form.querySelector(".drop"), submit=form.querySelector(".primary");
  let revision=0;
  drop.ondragover=e=>{e.preventDefault();drop.classList.add("drag")};
  drop.ondragleave=()=>drop.classList.remove("drag");
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove("drag");processFile(e.dataTransfer.files[0])};
  input.onchange=()=>processFile(input.files[0]);
  async function processFile(file){
    if(!file)return;
    const token=++revision;
    submit.disabled=true;
    try {
      ensure(file.size<12000000&&["image/png","image/jpeg","image/webp"].includes(file.type),"Choose a JPG, PNG or WebP under 12 MB.");
      const img=await createImageBitmap(file),canvas=document.createElement("canvas");
      const scale=Math.min(1,640/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale));
      canvas.height=Math.max(1,Math.round(img.height*scale));
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      img.close();
      if(form.isConnected&&revision===token)savePhoto(canvas.toDataURL("image/jpeg",.76));
    }catch(e){
      if(form.isConnected&&revision===token)toast(e.name==="Error"?e.message:"Unable to open this image. Choose another file.",true);
    }finally{
      if(token===revision){submit.disabled=false;input.value=""}
    }
  }
  return ()=>{revision++;submit.disabled=false};
}
