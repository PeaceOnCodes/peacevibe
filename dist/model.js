// A request becomes a loan on approval. Only one open loan can exist per item.
const key = "borrowboard.v1",
  uid = () =>
    crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
  now = () => Date.now();
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const delta = (date) =>
  Math.round((Date.parse(date) - Date.parse(day())) / 86400000);
const active = (r) => r.state === "Approved" && !r.returned;
const categories = [
  "Electronics",
  "Study supplies",
  "Sports",
  "Accessories",
  "Books",
  "Tools",
  "Clothing",
  "Other",
];
function seed() {
  const users = [
    "Ali Raza",
    "Ayesha Khan",
    "Hamza Ahmed",
    "Fatima Noor",
    "Zain Malik",
    "Sara Iqbal",
  ].map((name, i) => ({
    id: "u" + i,
    name,
    dept: [
      "Computer Science",
      "Architecture",
      "Electrical Engineering",
      "Business",
      "Design",
      "Mathematics",
    ][i],
  }));
  const items = [
    "Mirrorless Camera",
    "Scientific Calculator",
    "Basketball",
    "Wireless Headphones",
    "Physics Textbooks",
    "Campus Backpack",
    "Badminton Set",
    "Mini Projector",
    "Cordless Drill",
    "Wireless Mouse",
    "Arduino Uno",
    "Power Bank",
    "Lab Coat",
    "Camera Tripod",
    "Measuring Tape",
    "Acoustic Guitar",
  ].map((name, i) => ({
    id: "i" + i,
    name,
    owner: "u" + [0, 1, 0, 2, 0, 2, 3, 0, 4, 5, 0, 1, 0, 4, 3, 5][i],
    cat: categories[[0, 1, 2, 0, 4, 3, 2, 0, 5, 0, 0, 0, 6, 3, 5, 7][i]],
    pic: i,
    place: ["Central library", "Student centre", "Main cafeteria"][i % 3],
    condition: i % 3 ? "Good" : "Like new",
    desc: "",
  }));
  const requests = [
    [0, 1, -2],
    [1, 0, 0],
    [2, 3, 1],
    [3, 0, 3],
    [4, 2, 5],
    [7, 4, 4, "Pending"],
    [10, 1, 3, "Pending"],
    [5, 0, -8, "Returned"],
    [12, 1, -4, "Returned"],
    [9, 3, -6, "Returned"],
  ].map(([i, b, n, state = "Approved"], j) => ({
    id: "r" + j,
    item: "i" + i,
    by: "u" + b,
    due: day(n),
    state,
    date: state === "Pending" ? day() : day(-10),
    start: state === "Pending" ? null : day(-9),
    returned: state === "Returned" ? day(n) : null,
  }));
  items.unshift(...items.splice(5, 4));
  return { users, items, requests, me: "u0", wait: [], notes: [], read: [] };
}
let db,
  volatile = false;
try {
  db = JSON.parse(localStorage.getItem(key)) || seed();
  localStorage.setItem(key, JSON.stringify(db));
} catch {
  db = db || seed();
  volatile = true;
}
const me = () => db.me,
  user = (id) => db.users.find((u) => u.id === id),
  item = (id) => db.items.find((i) => i.id === id),
  req = (id) => db.requests.find((r) => r.id === id),
  loan = (id) => db.requests.find((r) => r.item === id && active(r)),
  own = (i) => i.owner === me(),
  pending = (r) => r.state === "Pending",
  mine = (r) => r.by === me() || own(item(r.item)),
  late = (r) => active(r) && Number.isFinite(delta(r.due)) && delta(r.due) < 0;
const listings = () => db.items.filter((i) => !i.deleted),
  loans = () =>
    db.requests
      .filter((r) => active(r) && mine(r))
      .sort((a, b) => String(a.due).localeCompare(String(b.due)));
function note(to, msg, route, target) {
  db.notes.unshift({ id: uid(), to, msg, route, target, time: now() });
}
function ensure(ok, msg = "This action is no longer available.") {
  if (!ok) throw Error(msg);
}
function change(fn, msg) {
  const before = structuredClone(db);
  try {
    if (!volatile) {
      const other = localStorage.getItem(key);
      if (other && other !== JSON.stringify(db)) {
        db = JSON.parse(other);
        closeModal();
        render();
        toast("Board updated in another tab. Please try again.");
        return;
      }
    }
    fn();
    if (!volatile) localStorage.setItem(key, JSON.stringify(db));
  } catch (e) {
    db = before;
    toast(
      e.name === "QuotaExceededError"
        ? "Storage full. Try a smaller photo."
        : e.message, true,
    );
    return;
  }
  closeModal();
  render();
  if (msg) toast(msg);
  return true;
}
function submitRequest(id, due, message) {
  const i = item(id);
  ensure(
    i &&
      !i.deleted &&
      !own(i) &&
      !loan(id) &&
      due &&
      Number.isFinite(delta(due)),
  );
  ensure(
    !db.requests.some((r) => r.item === id && pending(r) && r.by === me()),
    "You already requested this item.",
  );
  db.requests.unshift({
    id: uid(),
    item: id,
    by: me(),
    due,
    message,
    date: day(),
    state: "Pending",
  });
  note(i.owner, user(me()).name + " requested " + i.name, "Requests", db.requests[0].id);
}
function decide(id, state) {
  ensure(["Approved","Declined","Cancelled"].includes(state));
  const r = req(id),
    i = item(r.item);
  ensure(
    !i.deleted &&
      pending(r) &&
      (state === "Cancelled" ? r.by === me() : own(i)),
  );
  if (state === "Approved") {
    ensure(!loan(i.id), "Already lent out.");
    r.start = day();
    for (const other of db.requests.filter(
      (x) => x.item === i.id && x !== r && pending(x),
    )) {
      other.state = "Declined";
      other.reason = "Another request was approved.";
      note(other.by, i.name + " was lent to another student.", "Requests", other.id);
    }
    db.wait = db.wait.filter((w) => w.item !== i.id || w.by !== r.by);
  }
  r.state = state;
  note(
    state === "Cancelled" ? i.owner : r.by,
    i.name + " · Request " + state.toLowerCase(),
    "Requests", id,
  );
}
function giveBack(id) {
  const r = req(id),
    i = item(r.item);
  ensure(own(i) && active(r));
  r.returned = day();
  r.state = "Returned";
  note(r.by, i.name + " marked returned.", "My Stuff", id);
  db.wait
    .filter((w) => w.item === i.id)
    .forEach((w) =>
      note(w.by, i.name + " is available again.", "Explore Items", i.id),
    );
  db.wait = db.wait.filter((w) => w.item !== i.id);
}
function removeItem(id) {
  const i = item(id);
  ensure(own(i) && !loan(id), "Return this item before deleting it.");
  for (const r of db.requests.filter((r) => r.item === id && pending(r))) {
    r.state = "Cancelled";
    r.reason = "Listing removed";
    note(r.by, i.name + " was removed.", "Requests", r.id);
  }
  db.wait = db.wait.filter((w) => w.item !== id);
  i.deleted = true;
  delete i.photo;
}
function reliability(id) {
  const history = db.requests.filter(r => r.by === id && r.returned);
  const count = history.length;
  const timely = history.filter(r => r.returned <= r.due).length;
  return {count, timely, score: count ? Math.round(100 * timely / count) : null};
}
function trust(id) {
  const {count, score} = reliability(id);
  return count ? score + "% on time · " + count + " returned" : "New borrower";
}
