const $ = (s) => document.querySelector(s),
  modal = $("dialog");
const h = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const ico = (k, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
const btn = (label, act, cls = "", icon = "") =>
  `<button type="button" class="${cls}" onclick="${act}">${icon ? ico(icon, 17) : ""}${label}</button>`;
const ib = (icon, act, label, cls = "") =>
  `<button class="icon ${cls}" type="button" title="${label}" aria-label="${label}" onclick="${act}">${ico(icon, 19)}</button>`;
const link = (label, p, t = "") =>
  btn(label + ico("ArrowRight", 15), `go('${p}','${t}')`, "link");
const pretty = (d) =>
  !Number.isFinite(delta(d))?"No date":new Date(d + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(d.slice(0, 4) !== day().slice(0, 4) ? { year: "numeric" } : {}),
  });
function relative(d) {
  let n = delta(d);
  if(!Number.isFinite(n))return "Date unavailable";
  return n < 0
    ? Math.abs(n) + " day" + (n === -1 ? "" : "s") + " overdue"
    : n === 0
      ? "Due today"
      : n === 1
        ? "Due tomorrow"
        : "Due in " + n + " days";
}
const avatar = (id) =>
  `<span class="avatar a${db.users.indexOf(user(id)) % 5}">${h(
    user(id)
      .name.split(/ +/)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase(),
  )}</span>`;
const person = (id) =>
  `<span class="person">${avatar(id)}<span>${h(user(id).name)}</span></span>`;
const pic = (i) =>
  i.photo
    ? `<img class="pic" src="${h(i.photo)}" alt="">`
    : i.pic != null
      ? `<span class="pic" style="background-position:${((i.pic % 4) * 100) / 3}% ${(Math.floor(i.pic / 4) * 100) / 3}%"></span>`
      : `<span class="pic fallback">${ico(["Laptop", "BookOpen", "Volleyball", "Backpack", "BookOpen", "Wrench", "Shirt", "Box"][categories.indexOf(i.cat)] || "Box", 32)}</span>`;
const badge = (s) =>
  `<span class="badge ${{ Available: "green", Overdue: "red", "Lent out": "blue", Pending: "amber", Approved: "green" }[s] || "gray"}">${s}</span>`;
const status = (i) =>
  !loan(i.id) ? "Available" : late(loan(i.id)) ? "Overdue" : "Lent out";
const empty = (title, sub = "", action = "") =>
  `<div class="empty">${ico("PackageOpen", 32)}<h3>${title}</h3>${sub}${action}</div>`;
let page = "Dashboard",
  tab = "",
  query = "",
  category = "",
  available = false,
  sort = "Newest first",
  filter = "All",
  timer;
const nav = {
  Dashboard: "LayoutDashboard",
  "Explore Items": "Compass",
  Analytics: "ChartNoAxesColumn",
  "My Listings": "Package",
  Requests: "Inbox",
  "My Stuff": "Backpack",
  Notifications: "Bell",
};
const incoming = () =>
  db.requests.filter((r) => own(item(r.item)) && pending(r));
function notifications() {
  return [
    ...loans()
      .filter((r) => delta(r.due) <= 3)
      .map((r) => {
        const i = item(r.item);
        return {
          id: r.id + day(), target:r.id,
          route: "My Stuff",
          msg: i.name + " · " + relative(r.due),
          sub:
            (own(i)
              ? "With " + user(r.by).name
              : "Return to " + user(i.owner).name) +
            " · " +
            pretty(r.due),
          urgent: late(r),
        };
      }),
    ...db.notes.filter((n) => n.to === me()),
  ];
}
const unseen = (n) => !db.read.includes(me() + ":" + n.id);
function go(p, t = "") {
  const previous=$("nav .selected")?.getBoundingClientRect().top;
  drawer(false);
  closeModal();
  const entering=p!==page;
  page = p;
  tab = t;
  query = category = "";
  available = false;
  sort = "Newest first";
  filter = "All";
  render();
  $("main").focus({preventScroll:true});
  if(entering){
    enterPage();
    const next=$("nav .selected");
    if(next && previous!==undefined && !narrow.matches && !reduced.matches && KeyframeEffect.prototype.hasOwnProperty("pseudoElement")){
      const shift=previous-next.getBoundingClientRect().top;
      next.animate([
        {transform:"translateY("+shift+"px)",opacity:.6},
        {transform:"translateY("+(shift*.24)+"px) scale(.96,1.14)",offset:.48},
        {transform:"none",opacity:1}
      ],{duration:340,easing:"cubic-bezier(.22,1,.36,1)",pseudoElement:"::before"});
    }
  }
  window.scrollTo(0, 0);
}
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  dismiss();
});
function closeModal() {
  document.querySelector(".looks:popover-open")?.hidePopover();
  if (!modal.open) return;
  if ($("#toast")) document.body.append($("#toast"));
  const content = modal.firstElementChild;
  modal.getAnimations().forEach(a=>a.cancel());
  modal.close();
  // Release focus immediately. Keep the outgoing content only for its visual fade.
  modal.inert=true;
  const fade=modal.getAnimations().find(a=>a.transitionProperty==="opacity");
  function clear(){
    if(!modal.open && content===modal.firstElementChild) modal.replaceChildren();
  }
  if(fade) fade.finished.then(clear,clear);
  else clear();
}
function show(title, body) {
  closeModal();
  modal.inert=false;
  modal.innerHTML = `<div class="dialoghead"><h2 id="dialogTitle">${title}</h2>${themeButton()}${ib("X", "dismiss()", "Close")}</div><div class="body">${body}</div>`;
  modal.showModal();
  modal.scrollTop=0;
  if($("dialog form"))bindValidation($("dialog form"));
  motion(modal,[{opacity:0,transform:"translateY(10px) scale(.975)"},{opacity:1,transform:"none"}]);
  $("dialog form input")?.focus();
}
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss();
};
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!modal.open)drawer(false);
});
function render() {
  const u = user(me()),
    count = incoming().length,
    unread = notifications().filter(unseen).length;
  document.title = page + " · BorrowBoard";
  $("aside").innerHTML =
    `<div class="brand"><b>${ico("ArrowLeftRight", 23)}</b>BorrowBoard${ib("X", "drawer(false)", "Close menu", "mobile")}</div>
 <nav>${Object.entries(nav)
   .map(
     ([p, icon], idx) =>
       (idx === 0
         ? "<label>Workspace</label>"
         : idx === 3
           ? "<label>Personal</label>"
           : "") +
       btn(
         p +
           ((p === "Requests" ? count : p === "Notifications" ? unread : 0)
             ? `<em>${p === "Requests" ? count : unread}</em>`
             : ""),
         `go('${p}')`,
         page === p ? "selected" : "",
         icon,
       ),
   )
   .join("")}</nav>
 <div class="bottom">${btn("How it works", "help()", "", "CircleHelp")}<button onclick="go('Profile')" class="profile">${avatar(u.id)}<span>${h(u.name)}<small>${h(u.dept || "Student")}</small></span>${ico("ChevronRight", 16)}</button></div>`;
  $("header").innerHTML =
    `${ib("Menu", "drawer(true)", "Open menu", "mobile")}<div class="campus">${ico("GraduationCap",20)}<span>Campus</span>${ico("ChevronRight",14)}<strong>${h(page)}</strong></div><span class="mobbrand">BorrowBoard</span>
 <div class="right"><button class="command" aria-label="Quick search" onclick="palette()">${ico("Search",17)}<span>Search items and pages</span><kbd>${navigator.platform.includes("Mac")?"⌘ K":"Ctrl K"}</kbd></button>${themeButton()}${ib("Bell", "go('Notifications')", "Notifications", unread ? "dot" : "")}<button class="switch" onclick="switcher()" aria-label="Switch user" title="Switch user">${avatar(u.id)}<span>${h(u.name)}<small>Switch user</small></span>${ico("ChevronDown", 16)}</button></div>`;
  $("main").innerHTML =
    (volatile ? "<p>Session only. Browser storage unavailable.</p>" : "") +
    {
      Analytics: analytics,
      Dashboard: dashboard,
      "Explore Items": market,
      "My Listings": market,
      Requests: requestsPage,
      "My Stuff": stuff,
      Notifications: alerts,
      Profile: profile,
    }[page]();
  if ($("#results")) results();
  if(document.querySelectorAll(".incoming").length===2)$(".incoming").parentElement.classList.add("requestsPair");
  $("nav .selected")?.setAttribute("aria-current","page");
}
const add = () => btn("List an item", "edit()", "primary", "Plus");
const heading = (title, sub, action = "") =>
  `<div class="heading"><div><h1>${title}</h1><p>${sub}</p></div>${action}</div>`;
const section = (title, action, body) =>
  `<section><div class="sectionhead"><h2>${title}</h2>${action}</div>${body}</section>`;
function activity() {
  const rows = db.requests
    .filter(mine)
    .flatMap((r) => {
      const i = item(r.item),
        who = own(i) ? user(r.by).name : "You";
      const events = [
        { d: r.date, t: who + " requested " + i.name, icon: "Inbox" },
      ];
      if (r.start)
        events.unshift({
          d: r.start,
          t: who + " borrowed " + i.name,
          icon: "ArrowDownLeft",
        });
      if (r.returned)
        events.unshift({
          d: r.returned,
          t: who + " returned " + i.name,
          icon: "Check",
        });
      return events;
    })
    .sort((a, b) => b.d.localeCompare(a.d))
    .slice(0, 4);
  return rows.length
    ? '<section><div class="sectionhead"><h2>Recent activity</h2></div>' +
        rows
          .map(
            (x) =>
              '<div class="activity">' +
              ico(x.icon) +
              "<span>" +
              h(x.t) +
              "</span><small>" +
              pretty(x.d) +
              "</small></div>",
          )
          .join("") +
        "</section>"
    : section("Recent activity","",empty("No activity yet","List an item or send your first request.",link("Explore items","Explore Items")));
}
function dashboard() {
  const list = loans(),
    incomingList = incoming(),
    over = list.filter(late);
  const stats = [
    [
      "My listings",
      "Package",
      listings().filter(own).length,
      "green",
      "My Listings",
      "",
    ],
    [
      "Borrowed",
      "ArrowDownLeft",
      list.filter((r) => r.by === me()).length,
      "blue",
      "My Stuff",
      "Borrowed",
    ],
    [
      "Lent out",
      "ArrowUpRight",
      list.filter((r) => own(item(r.item))).length,
      "purple",
      "My Stuff",
      "Lent out",
    ],
    ["Overdue", "Clock", over.length, "red", "My Stuff", "Overdue"],
  ];
  return (
    heading(
      "Welcome back, " + h(user(me()).name.split(" ")[0]),
      new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }) + ` · ${incomingList.length ? incomingList.length+" request"+(incomingList.length===1?"":"s")+" to review" : "No pending requests"}`,
      add(),
    ) +
    `<div class="stats">${stats.map(([title, icon, n, c, p, t]) => `<button onclick="go('${p}','${t}')"><span class="tile ${c}">${ico(icon, 22)}</span><span>${title}<strong>${n}</strong></span>${ico("ChevronRight", 16)}</button>`).join("")}</div>
 <div class="split">${section(
   "Active loans",
   link("View all", "My Stuff", "Active"),
   list.length
     ? `<div class="table"><div class="tr th"><span>Item</span><span>Student</span><span>Due date</span></div>${list
         .slice(0, 4)
         .map((r) => {
           let i = item(r.item);
           return `<button class="tr" onclick="details('${i.id}')"><span class="identity">${pic(i)}<span>${h(i.name)}<small>${own(i) ? "Lent out" : "Borrowed"}</small></span></span>${person(own(i) ? r.by : i.owner)}<span class="due ${late(r) ? "danger" : delta(r.due) === 0 ? "warn" : ""}">${pretty(r.due)}<small class="dueLabel">${relative(r.due)}</small></span></button>`;
         })
         .join("")}</div>`
     : empty("No active loans", "Borrow or lend an item to see it here."),
 )}
 ${section(
   "Incoming requests",
   link("View all", "Requests"),
   incomingList.length
     ? incomingList
         .slice(0, 2)
         .map((r) => {
           let i = item(r.item);
           return `<div class="incoming"><div class="identity">${pic(i)}<span>${h(i.name)}<small>${h(user(r.by).name)} · Due ${pretty(r.due)}</small><small class="trust">${ico("ShieldCheck",14)} ${trust(r.by)}</small></span></div>${actions(r)}</div>`;
         })
         .join("")
     : empty("All caught up", "New requests will appear here."),
 )}</div>
 <div class="sectionhead recent"><h2>Recently listed</h2>${link("Explore all", "Explore Items")}</div><div class="grid compact">${listings()
   .slice(0, 4)
   .map((i) => card(i, true))
   .join("")}</div><div class="reports tail">${deadlines(list)}${activity()}</div>`
  );
}
function card(i, compact = false) {
  let l = loan(i.id),
    p = db.requests.some((r) => pending(r) && r.by === me() && r.item === i.id);
  return `<article><button class="product" onclick="details('${i.id}')"><div class="photo">${pic(i)}${badge(p?"Pending":status(i))}</div><div class="info"><small>${h(i.cat)}</small><h3>${h(i.name)}</h3>${person(i.owner)}${l && !compact ? `<small class="${late(l) ? "danger" : ""}">With ${h(user(l.by).name)} · Due ${pretty(l.due)}</small>` : ""}</div></button>${compact ? "" : `<div class="foot">${own(i) ? btn("Edit", `edit('${i.id}')`, "", "Pencil") + ib("Trash2", `del('${i.id}')`, "Delete item", "danger") + (l ? returnBtn(l) : "") : l || p ? btn(p ? "Request pending" : "View details", `details('${i.id}')`) : btn("Request to borrow", `ask('${i.id}')`, "soft", "ArrowUpRight")}</div>`}</article>`;
}
const opts = (list, val) =>
  list
    .map((s) => `<option ${s === val ? "selected" : ""}>${h(s)}</option>`)
    .join("");
function market() {
  return (
    heading(
      page,
      page === "My Listings"
        ? "Manage the items you share with campus."
        : "Discover items shared by students on campus.",
      add(),
    ) +
    `<div class="toolbar"><div class="search">${ico("Search")}<input type="search" placeholder="Search by name or category" aria-label="Search items" value="${h(query)}" oninput="query=this.value;results()"></div><select aria-label="Category" onchange="category=this.value;results()"><option value="">All categories</option>${opts(allCategories(), category)}</select><label class="check"><input type="checkbox" ${available ? "checked" : ""} onchange="available=this.checked;results()">Available now</label></div><div class="bar"><span id="count"></span><select aria-label="Sort" onchange="sort=this.value;results()">${opts(["Newest first", "Oldest first", "Name A–Z"], sort)}</select></div><div id="results"></div>`
  );
}
function results() {
  let arr = listings().filter(
    (i) =>
      (page !== "My Listings" || own(i)) &&
      [i.name,i.cat].some(t=>t.toLowerCase().includes(query.trim().toLowerCase())) &&
      (!category || i.cat === category) &&
      (!available || !loan(i.id)),
  );
  if (sort === "Oldest first") arr.reverse();
  if (sort === "Name A–Z") arr.sort((a, b) => a.name.localeCompare(b.name));
  $("#count").innerHTML =
    arr.length +
    " item" +
    (arr.length === 1 ? "" : "s") +
    (category || query || available
      ? btn("Clear filters", "go(page)", "link")
      : "");
  $("#results").innerHTML = arr.length
    ? `<div class="grid">${arr.map((i) => card(i)).join("")}</div>`
    : empty(
        "No items found",
        query||category||available?"Try another name or clear the filters.":"Share your first item with campus.",
        query || category || available
          ? btn("Clear filters", "go(page)")
          : add(),
      );
}
const tabs = (values, selected) =>
  `<div class="tabs">${values.map((t) => btn(t, `tab='${t}';filter='All';render()`, selected === t ? "active" : "")).join("")}</div>`;
const returnBtn = (r) =>
  btn("Mark returned", `confirmReturn('${r.id}')`, "soft", "Check");
function actions(r) {
  if (!pending(r)) return "";
  const b = (text, state, cls, ic) =>
    btn(
      text,
      `change(()=>decide('${r.id}','${state}'),'Request ${state.toLowerCase()}')`,
      cls,
      ic,
    );
  return `<div class="actions">${own(item(r.item)) ? b("Approve", "Approved", "primary", "Check") + b("Decline", "Declined", "", "X") : b("Cancel request", "Cancelled", "", "X")}</div>`;
}
function requestsPage() {
  tab = tab || "Incoming";
  let rows = db.requests.filter(
    (r) =>
      (tab === "Incoming" ? own(item(r.item)) : r.by === me()) &&
      (filter === "All" || r.state === filter),
  );
  return (
    heading("Requests", "Review borrowing requests and track your own.") +
    `<div class="bar">${tabs(["Incoming", "Outgoing"], tab)}<select aria-label="Request status" onchange="filter=this.value;render()">${opts(["All", "Pending", "Approved", "Declined", "Cancelled", "Returned"], filter)}</select></div>` +
    (rows.length
      ? rows.map((r) => record(r, true)).join("")
      : empty(
          "No matching requests",
          "Requests in this group will appear here.",
        ))
  );
}
function record(r, request = false) {
  const i = item(r.item),
    owner = own(i),
    id = owner ? r.by : i.owner;
  return `<section class="record" tabindex="-1" id="row-${r.id}"><div class="identity">${pic(i)}<div><h3>${h(i.name)}</h3><small>${owner ? "Borrower" : "Owner"} · ${h(user(id).name)}</small>${request && owner ? `<small>${trust(id)}</small>` : ""}${request && r.message ? `<p>“${h(r.message)}”</p>` : ""}${r.reason ? `<small>${h(r.reason)}</small>` : ""}</div></div>
 <div>${badge(late(r) ? "Overdue" : !request && active(r) ? (owner ? "Lent out" : "Borrowed") : r.state)}<small>${request ? "Requested " + pretty(r.date) : "Started " + pretty(r.start)} · Due ${pretty(r.due)}</small>${active(r) ? `<small class="${late(r) ? "danger" : ""}">${relative(r.due)}</small>` : r.returned ? `<small>Returned ${pretty(r.returned)}</small>` : ""}</div>
 <div>${request && pending(r) ? actions(r) : !request && owner && active(r) ? returnBtn(r) : i.deleted ? "Listing removed" : btn("View item", `details('${i.id}')`)}</div></section>`;
}
function stuff() {
  tab = tab || "Active";
  let rows =
    tab === "History"
      ? db.requests.filter((r) => r.returned && mine(r))
      : loans().filter(
          (r) =>
            tab === "Active" ||
            (tab === "Borrowed" && r.by === me()) ||
            (tab === "Lent out" && own(item(r.item))) ||
            (tab === "Overdue" && late(r)),
        );
  return (
    heading(
      "My Stuff",
      "Track what you have, who has your items and when they’re due.",
    ) +
    tabs(["Active", "Borrowed", "Lent out", "Overdue", "History"], tab) +
    (rows.length
      ? rows.map((r) => record(r)).join("")
      : empty(
          "Nothing here yet",
          tab === "Overdue" ? "No overdue loans." : tab==="History"?"Completed loans will appear here.":"Your approved loans will appear here.",
          link("Explore items", "Explore Items"),
        ))
  );
}
function readNotes(id) {
  const entries = notifications().filter(
    (n) => unseen(n) && (!id || n.id === id),
  );
  change(() => db.read.push(...entries.map((n) => me() + ":" + n.id)));
}
function switcher() {
  show(
    "Switch user",
    db.users
      .map(
        (u) =>
          `<button class="notice" onclick="if(change(()=>db.me='${u.id}'))go('Dashboard')">${avatar(u.id)}<span>${h(u.name)}<small>${h(u.dept)}</small></span>${u.id === me() ? ico("Check") : ""}</button>`,
      )
      .join("") +
      `<div class="actions">${btn("Add user", "newUser()", "primary", "UserPlus")}</div>`,
  );
}
const field = (label, name, value = "", required = false, max = 65) =>
  `<label>${label}<input name="${name}" value="${h(value)}" ${required ? 'required pattern=".*\\S.*"' : ""} maxlength="${max}"></label>`;
const submit = (label) =>
  `<div class="actions end">${btn("Cancel", "dismiss()")}<button class="primary">${label}</button></div>`;
function newUser() {
  show(
    "Add user",
    `<form>${field("Full name", "name", "", true, 40)}${field("Department (optional)", "dept")}${submit("Create user")}</form>`,
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    let f = new FormData(e.target);
    if(change(() => {
      let id = uid();
      db.users.push({
        id,
        name: f.get("name").trim(),
        dept: f.get("dept").trim(),
      });
      db.me = id;
    }, "User created"))
    go("Dashboard");
  };
}
function details(id) {
  const i = item(id),
    r = loan(id),
    p = db.requests.find((x) => pending(x) && x.item === id && x.by === me()),
    queue = db.wait.filter((w) => w.item === id),
    pos = queue.findIndex((w) => w.by === me());
  const action = own(i)
    ? btn("Edit", `edit('${id}')`, "", "Pencil") +
      (r ? returnBtn(r) : btn("Delete", `del('${id}')`, "danger", "Trash2"))
    : r
      ? r.by === me()
        ? link("My Stuff", "My Stuff")
        : btn(
            pos < 0 ? "Join waitlist" : "Leave waitlist · #" + (pos + 1),
            `toggleWait('${id}')`,
            "soft",
            "Clock",
          )
      : p
        ? actions(p)
        : btn("Request to borrow", `ask('${id}')`, "primary", "ArrowUpRight");
  show(
    "Item details",
    `<div class="detail">${pic(i)}${badge(status(i))}<h2>${h(i.name)}</h2><p>${h(i.cat)} · ${h(i.condition)}</p><p>${h(i.desc)}</p><p>${ico("MapPin", 15)} ${h(i.place || "Arrange pickup with owner")}</p><div class="owner">Owner ${person(i.owner)}</div>${r ? `<p class="${late(r) ? "danger" : ""}">With ${h(user(r.by).name)} · Due ${pretty(r.due)} · ${relative(r.due)}</p>` : ""}${p ? badge("Pending") : ""}${r&&r.by!==me()&&!own(i)?`<p class="queue">${pos<0?"Join the waitlist":`You are #${pos+1} in the queue`}. We notify everyone waiting when the item returns. Send a request for owner approval then.</p>`:""}<div class="actions">${action}</div></div>`,
  );
}
function toggleWait(id) {
  change(() => {
    ensure(loan(id) && !own(item(id)) && loan(id).by !== me());
    let w = db.wait.find((w) => w.by === me() && w.item === id);
    if (w) db.wait.splice(db.wait.indexOf(w), 1);
    else db.wait.push({ by: me(), item: id });
  }, "Waitlist updated");
}
function ask(id) {
  const i = item(id);
  show(
    "Request to borrow",
    `<form><div class="identity">${pic(i)}<span>${h(i.name)}<small>Owner · ${h(user(i.owner).name)}</small></span></div><label>Return date<input type="date" required name="due" oninput="$('#hint').hidden=!this.value||this.value>=day()"></label><small hidden id="hint" class="warn">This will be overdue as soon as it’s approved.</small><label>Message (optional)<textarea name="message" maxlength="250" placeholder="Add a note for the owner"></textarea></label>${submit("Send request")}</form>`,
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    let f = new FormData(e.target);
    change(
      () => submitRequest(id, f.get("due"), f.get("message").trim()),
      "Request sent",
    );
  };
}
function confirmReturn(id) {
  const r = req(id);
  show(
    "Mark as returned?",
    `<p>Confirm you received <b>${h(item(r.item).name)}</b> from ${h(user(r.by).name)}. It will be available again.</p><div class="actions end">${btn("Cancel", "dismiss()")}${btn("Confirm return", `change(()=>giveBack('${id}'),'Item returned')`, "primary")}</div>`,
  );
}
function del(id) {
  if (loan(id)) return toast("Mark this item returned before deleting it.",true);
  show(
    "Delete listing?",
    `<p>Remove <b>${h(item(id).name)}</b> and cancel its pending requests? This cannot be undone.</p><div class="actions end">${btn("Cancel", "dismiss()")}${btn("Delete item", `change(()=>removeItem('${id}'),'Listing deleted')`, "delete")}</div>`,
  );
}
function edit(id) {
  const i = id ? item(id) : { owner: me(), condition: "Good" };
  if (!own(i)) return;
  show(
    id ? "Edit item" : "List an item",
    `<form><div class="identity">${avatar(me())}Owner · ${h(user(me()).name)}</div>${field("Item name", "name", i.name, true)}
 <div class="pair"><label>Category<select required name="cat"><option value="">Choose category</option>${opts(categories, i.cat && !categories.includes(i.cat) ? "Other" : i.cat)}</select></label><label>Condition<select name="condition">${opts(["Like new", "Good", "Fair"], i.condition)}</select></label></div>
 <label hidden id="customLabel">Category name<input name="custom" maxlength="40" required disabled list="knownCats" placeholder="e.g. Musical instruments" value="${h(i.cat&&!categories.includes(i.cat)?i.cat:"")}"><datalist id="knownCats">${opts(allCategories().filter(c=>!categories.includes(c)))}</datalist></label>
 ${field("Pickup location (optional)", "place", i.place)}<label>Description (optional)<textarea name="desc" maxlength="450">${h(i.desc)}</textarea></label>
 <label class="drop">${ico("ImagePlus",21)} Add or drop a photo <small>Optional · JPG, PNG or WebP under 12 MB</small><input type="file" accept="image/jpeg,image/png,image/webp"></label><div id="preview" class="identity"></div>${submit(id ? "Save changes" : "List item")}</form>`,
  );
  let photo = i.photo,
    picture = i.pic,
    form = $("form"),
    input = $("[type=file]");
  const custom=form.elements.custom;
  function revealCategory(focus){
    const enabled=form.elements.cat.value==="Other";
    $("#customLabel").hidden=custom.disabled=!enabled;
    if(enabled&&focus){
      custom.focus();
      motion($("#customLabel"),[{opacity:0,transform:"translateY(-5px)"},{opacity:1,transform:"none"}]);
    }
  }
  form.elements.cat.onchange=()=>revealCategory(true);
  custom.oninput=()=>{
    const label=custom.value.trim();
    custom.setCustomValidity(!label||label.toLowerCase()==="other"?"Enter a specific category name.":"");
  };
  revealCategory(false);
  if(!custom.disabled)custom.oninput();
  function preview() {
    $("#preview").innerHTML =
      photo || picture != null
        ? pic({ photo, pic: picture }) + btn("Remove photo", "", "link")
        : "";
    if ($("#preview button"))
      $("#preview button").onclick = () => {
        cancelUpload();
        photo = null;
        picture = null;
        input.value = "";
        preview();
      };
  }
  preview();
  const cancelUpload=bindDrop(form,input,data=>{photo=data;picture=null;preview()});
  form.onsubmit = (e) => {
    e.preventDefault();
    if(form.querySelector(".primary").disabled)return;
    let values = Object.fromEntries(new FormData(form));
    for (let k in values) values[k] = values[k].trim();
    change(
      () => {
        ensure(own(i) && (!id || (own(item(id))&&!item(id).deleted)) && categories.includes(values.cat) && values.name, "Enter an item name.");
        if(values.cat==="Other"){
          const label=(values.custom||"").replace(/\s+/g," ");
          ensure(label && label.toLowerCase()!=="other" && label.length<=40,"Enter a specific category name.");
          values.cat=allCategories().find(c=>c.toLowerCase()===label.toLowerCase())||label;
        }
        delete values.custom;
        let data = { ...values, photo, pic: picture };
        if (id) Object.assign(item(id), data);
        else db.items.unshift({ ...data, id: uid(), owner: me() });
        query = category = "";
        available = false;
        sort = "Newest first";
      },
      id ? "Changes saved" : "Item listed",
    );
  };
}
function help() {
  drawer(false);
  show(
    "How it works",
    "<h3>1. List or explore</h3><p>Share an item or find one by name and category.</p><h3>2. Request and approve</h3><p>Choose a return date. Switch to the owner using the top right menu to approve or decline in Requests.</p><h3>3. Track and return</h3><p>Open My Stuff to check deadlines. The owner confirms the return. Past dates are allowed for testing.</p><p>Demo accounts and data are stored only in this browser.</p>",
  );
}
let today = day();
function refresh() {
  if (!modal.open && day() !== today) {
    today = day();
    render();
  }
}
window.addEventListener("focus", refresh);
setInterval(refresh, 30000);
window.addEventListener("storage", (e) => {
  if (e.key === key && e.newValue) {
    db = JSON.parse(e.newValue);
    closeModal();
    render();
  }
});
render();
drawer(false);
enterPage();
