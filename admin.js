import { isDemo, adminLogin, adminLogout, onAdminState, listLetters, deleteLetters, setReported } from "./store.js";

const $ = (s) => document.querySelector(s);
let letters = [];
let onlyReported = false;
const selected = new Set(); // 선택된 편지 id

function fmt(ms) {
  return new Date(ms).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
}

const visibleRows = () => (onlyReported ? letters.filter((l) => l.reported) : letters);

function updateSelection() {
  const rows = visibleRows();
  const n = rows.filter((l) => selected.has(l.id)).length;
  $("#selCount").textContent = `${n}개 선택`;
  $("#delSel").disabled = n === 0;
  $("#delSel").textContent = n ? `선택 삭제 (${n})` : "선택 삭제";
  const all = $("#selAll");
  all.checked = rows.length > 0 && n === rows.length;
  all.indeterminate = n > 0 && n < rows.length;
  all.disabled = rows.length === 0;
}

function render() {
  // 사라진 편지는 선택에서 제외
  const ids = new Set(letters.map((l) => l.id));
  [...selected].forEach((id) => { if (!ids.has(id)) selected.delete(id); });
  $("#total").textContent = letters.length;
  $("#reportedCnt").textContent = letters.filter((l) => l.reported).length;
  const list = $("#list");
  list.innerHTML = "";
  const rows = visibleRows();
  if (!rows.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = onlyReported ? "신고된 편지가 없어요." : "아직 도착한 편지가 없어요.";
    list.appendChild(p);
    updateSelection();
    return;
  }
  rows.forEach((l) => {
    const card = document.createElement("article");
    card.className = "card" + (l.reported ? " rep" : "") + (selected.has(l.id) ? " picked" : "");

    const meta = document.createElement("div");
    meta.className = "meta";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.className = "pick";
    chk.checked = selected.has(l.id);
    chk.setAttribute("aria-label", `${l.nickname}님의 편지 선택`);
    chk.onchange = () => {
      chk.checked ? selected.add(l.id) : selected.delete(l.id);
      card.classList.toggle("picked", chk.checked);
      updateSelection();
    };
    const who = document.createElement("strong");
    who.textContent = l.nickname + (l.reported ? " 🚩" : "");
    const left = document.createElement("label");
    left.className = "who";
    left.append(chk, who);
    const when = document.createElement("span");
    when.textContent = fmt(l.createdAt);
    meta.append(left, when);

    const body = document.createElement("p");
    body.className = "body";
    body.textContent = l.content; // textContent → 편지 내용에 HTML이 있어도 실행되지 않음

    const acts = document.createElement("div");
    acts.className = "row-actions";
    const rep = document.createElement("button");
    rep.className = "btn ghost";
    rep.textContent = l.reported ? "신고 해제" : "신고 표시";
    rep.onclick = async () => { await setReported(l.id, !l.reported); l.reported = !l.reported; render(); };
    const del = document.createElement("button");
    del.className = "btn danger";
    del.textContent = "삭제";
    del.onclick = async () => {
      if (!confirm(`${l.nickname}님의 편지를 삭제할까요?\n(트리의 장식도 함께 사라지고, 되돌릴 수 없어요)`)) return;
      await deleteLetters([l.id]);
      letters = letters.filter((x) => x.id !== l.id);
      selected.delete(l.id);
      render();
    };
    acts.append(rep, del);

    card.append(meta, body, acts);
    list.appendChild(card);
  });
}

async function load() {
  try {
    letters = await listLetters();
    render();
  } catch (e) {
    console.error(e);
    $("#list").innerHTML = "";
    const p = document.createElement("p");
    p.className = "error";
    p.textContent = "편지를 불러오지 못했어요. 관리자 계정으로 로그인했는지, Firestore 규칙이 설정됐는지 확인해주세요.";
    $("#list").appendChild(p);
  }
}

$("#filterAll").onclick = () => { onlyReported = false; render(); };
$("#filterRep").onclick = () => { onlyReported = true; render(); };

// 전체 선택: 지금 화면에 보이는 편지(필터 적용)만 선택/해제
$("#selAll").onchange = (e) => {
  visibleRows().forEach((l) => (e.target.checked ? selected.add(l.id) : selected.delete(l.id)));
  render();
};

// 선택 삭제
$("#delSel").onclick = async () => {
  const ids = visibleRows().filter((l) => selected.has(l.id)).map((l) => l.id);
  if (!ids.length) return;
  if (!confirm(`선택한 편지 ${ids.length}통을 삭제할까요?\n(트리의 장식도 함께 사라지고, 되돌릴 수 없어요)`)) return;
  const btn = $("#delSel");
  btn.disabled = true;
  btn.textContent = "삭제 중...";
  try {
    await deleteLetters(ids);
    const del = new Set(ids);
    letters = letters.filter((l) => !del.has(l.id));
    ids.forEach((id) => selected.delete(id));
  } catch (e) {
    console.error(e);
    alert("삭제하지 못했어요. 잠시 후 다시 시도해주세요.");
  }
  render();
};
$("#refresh").onclick = load;
$("#logout").onclick = async () => { await adminLogout(); location.reload(); };
if (isDemo) $("#demoChip").hidden = false;

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#loginErr");
  err.hidden = true;
  try {
    await adminLogin($("#email").value.trim(), $("#pw").value);
  } catch {
    err.textContent = "로그인에 실패했어요. 이메일과 비밀번호를 확인해주세요.";
    err.hidden = false;
  }
});

onAdminState((user) => {
  const ok = !!user;
  $("#loginForm").hidden = ok;
  $("#panel").hidden = !ok;
  if (ok) load();
});
