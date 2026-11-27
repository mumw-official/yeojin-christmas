// 저장소 계층: Firebase가 설정돼 있으면 Firestore, 아니면 localStorage(데모 모드)
import { firebaseConfig } from "./config.js";

export const isDemo = firebaseConfig.apiKey.startsWith("YOUR_");
// 주소 뒤에 ?test=1 을 붙이면 "1기기 1통" 제한 없이 계속 테스트할 수 있어요.
export const TEST = new URLSearchParams(location.search).get("test") === "1";

const FB = "https://www.gstatic.com/firebasejs/10.14.1/";
let fb = null;

async function init() {
  if (fb) return fb;
  const [app, fs, auth] = await Promise.all([
    import(FB + "firebase-app.js"),
    import(FB + "firebase-firestore.js"),
    import(FB + "firebase-auth.js"),
  ]);
  const a = app.initializeApp(firebaseConfig);
  fb = { fs, auth, db: fs.getFirestore(a), au: auth.getAuth(a) };
  return fb;
}

async function ensureUser(fresh = false) {
  const { auth, au } = await init();
  if (fresh) { await auth.signOut(au); return (await auth.signInAnonymously(au)).user; }
  if (au.currentUser) return au.currentUser;
  return (await auth.signInAnonymously(au)).user;
}

/* ---------- 데모 모드 ---------- */
const LS = "yeojin-letters";
const demoRead = () => JSON.parse(localStorage.getItem(LS) || "[]");
const demoWrite = (v) => localStorage.setItem(LS, JSON.stringify(v));
const OS = "yeojin-orn"; // 트리 장식(데모): 편지를 지워도 장식은 남음
const ornRead = () => JSON.parse(localStorage.getItem(OS) || "[]");

/* ---------- 공개 기능 ---------- */
const SENT_KEY = "yeojin-sent";
export const markSent = () => { if (TEST) return; try { localStorage.setItem(SENT_KEY, "1"); } catch {} };

// 이 기기(브라우저)에서 이미 편지를 보냈는지
export async function hasSent() {
  if (TEST) return false;
  try { if (localStorage.getItem(SENT_KEY)) return true; } catch {}
  if (isDemo) return false;
  try {
    const { fs, db } = await init();
    const user = await ensureUser();
    const snap = await fs.getDoc(fs.doc(db, "letters", user.uid));
    if (snap.exists()) { markSent(); return true; }
  } catch (e) { console.warn(e); }
  return false;
}

export async function addLetter({ nickname, content, paper }) {
  if (await hasSent()) throw new Error("already-sent");
  if (isDemo) {
    const list = demoRead();
    const id = crypto.randomUUID();
    list.unshift({
      id,
      nickname, content, paper,
      createdAt: Date.now(),
      reported: false,
    });
    demoWrite(list);
    const orn = ornRead();
    orn.push({ id, seq: orn.length + 1, paper });
    localStorage.setItem(OS, JSON.stringify(orn));
    markSent();
    return;
  }
  const { fs, db } = await init();
  const user = await ensureUser(TEST); // 테스트 모드: 매번 새 익명 계정으로 작성
  const counterRef = fs.doc(db, "stats", "counter");
  try {
    await fs.runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const n = (snap.exists() ? snap.data().count : 0) + 1;
      tx.update(counterRef, { count: n });
      // 문서 ID = 익명 로그인 uid → 한 브라우저당 1통
      tx.set(fs.doc(db, "letters", user.uid), { nickname, content, paper, reported: false, createdAt: fs.serverTimestamp() });
      // 트리에 표시되는 공개 장식 (닉네임·내용은 없음). seq = 몇 번째 편지인지
      tx.set(fs.doc(db, "ornaments", user.uid), { paper, seq: n, createdAt: fs.serverTimestamp() });
    });
  } catch (e) {
    if (e.code === "permission-denied") throw new Error("already-sent");
    throw e;
  }
  markSent();
}

export async function getCount() {
  if (isDemo) return ornRead().length;
  const { fs, db } = await init();
  const snap = await fs.getDoc(fs.doc(db, "stats", "counter"));
  return snap.exists() ? snap.data().count : 0;
}

// 트리 한 페이지(per개)의 장식 목록 → [{seq, paper}]
export async function getPage(page, per) {
  const start = page * per;
  if (isDemo) return ornRead().filter((o) => o.seq > start && o.seq <= start + per);
  const { fs, db } = await init();
  const q = fs.query(
    fs.collection(db, "ornaments"),
    fs.where("seq", ">", start), fs.where("seq", "<=", start + per), fs.orderBy("seq")
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ seq: d.data().seq, paper: d.data().paper }));
}

/* ---------- 관리자 기능 ---------- */
export async function adminLogin(email, pw) {
  if (isDemo) return true;
  const { auth, au } = await init();
  await auth.signInWithEmailAndPassword(au, email, pw);
  return true;
}
export async function adminLogout() {
  if (isDemo) return;
  const { auth, au } = await init();
  await auth.signOut(au);
}
export async function onAdminState(cb) {
  if (isDemo) return cb({ demo: true });
  const { auth, au } = await init();
  auth.onAuthStateChanged(au, (u) => cb(u && !u.isAnonymous ? u : null));
}

export async function listLetters() {
  if (isDemo) return demoRead();
  const { fs, db } = await init();
  const q = fs.query(fs.collection(db, "letters"), fs.orderBy("createdAt", "desc"));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const v = d.data();
    return { id: d.id, ...v, createdAt: v.createdAt ? v.createdAt.toMillis() : Date.now() };
  });
}

// 편지를 삭제하면 트리 장식도 같이 사라지고, 뒤의 장식 번호가 당겨져요. (여러 개 한 번에 가능)
export async function deleteLetters(ids) {
  if (!ids.length) return;
  if (isDemo) {
    const del = new Set(ids);
    demoWrite(demoRead().filter((l) => !del.has(l.id)));
    const orn = ornRead().filter((o) => !del.has(o.id)).map((o, i) => ({ ...o, seq: i + 1 }));
    localStorage.setItem(OS, JSON.stringify(orn));
    return;
  }
  const { fs, db } = await init();
  // 1) 편지와 장식 삭제 (장식 문서 ID = 편지 문서 ID)
  for (let i = 0; i < ids.length; i += 200) {
    const batch = fs.writeBatch(db);
    ids.slice(i, i + 200).forEach((id) => {
      batch.delete(fs.doc(db, "letters", id));
      batch.delete(fs.doc(db, "ornaments", id));
    });
    await batch.commit();
  }
  // 2) 남은 장식 번호를 1부터 다시 매기고, 카운터를 실제 개수에 맞춤
  const snap = await fs.getDocs(fs.query(fs.collection(db, "ornaments"), fs.orderBy("seq")));
  const fixes = [];
  snap.docs.forEach((d, i) => { if (d.data().seq !== i + 1) fixes.push([d.ref, i + 1]); });
  for (let i = 0; i < fixes.length; i += 400) {
    const batch = fs.writeBatch(db);
    fixes.slice(i, i + 400).forEach(([ref, seq]) => batch.update(ref, { seq }));
    await batch.commit();
  }
  await fs.updateDoc(fs.doc(db, "stats", "counter"), { count: snap.size });
}
export const deleteLetter = (id) => deleteLetters([id]);

export async function setReported(id, reported) {
  if (isDemo) {
    demoWrite(demoRead().map((l) => (l.id === id ? { ...l, reported } : l)));
    return;
  }
  const { fs, db } = await init();
  await fs.updateDoc(fs.doc(db, "letters", id), { reported });
}
