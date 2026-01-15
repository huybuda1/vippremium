
const ADMIN_CODE_HASH =
  "544983c2b82dd756f6b172dbcb13de0be7486cfc27ed02be607e37ac71054af2";
const LS_KEYS = "VIP_KEYS_DB";
const LS_APPS = "VIP_APPS_DB";
const MAX_FAIL = 3;
const BAN_MINUTES = 5;
const LS_ACCESS = "VIP_ACCESS_OK";
const LS_FAILS = "VIP_FAILS";
const LS_BAN_UNTIL = "VIP_BAN_UNTIL";
const keyGate = document.getElementById("keyGate");
const vipPage = document.getElementById("vipPage");
const keyInput = document.getElementById("keyInput");
const btnCheck = document.getElementById("btnCheck");
const btnLogout = document.getElementById("btnLogout");
const keyMsg = document.getElementById("keyMsg");
const copyStatus = document.getElementById("copyStatus");
const appList = document.getElementById("appList");
window.addEventListener("load", () => {
  if (localStorage.getItem(LS_ACCESS) === "true") {
    showVIP();
    return;
  }
  refreshBanUI();
});
btnCheck?.addEventListener("click", () => checkInput());
keyInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") checkInput();
});
function refreshBanUI() {
  const banUntil = Number(localStorage.getItem(LS_BAN_UNTIL) || 0);
  const now = Date.now();

  if (now < banUntil) {
    const remainMs = banUntil - now;
    const remainMin = Math.ceil(remainMs / 60000);

    if (keyMsg) {
      keyMsg.innerHTML = `<span class="err">⛔ Bạn đang bị cấm nhập. Thử lại sau ${remainMin} phút.</span>`;
    }
    if (btnCheck) btnCheck.disabled = true;
    if (keyInput) keyInput.disabled = true;

    const t = setInterval(() => {
      const n = Date.now();
      if (n >= banUntil) {
        clearInterval(t);
        if (btnCheck) btnCheck.disabled = false;
        if (keyInput) keyInput.disabled = false;
        if (keyMsg) keyMsg.innerHTML = "";

        localStorage.setItem(LS_FAILS, "0");
        localStorage.removeItem(LS_BAN_UNTIL);
      }
    }, 1000);

    return true;
  }

  if (btnCheck) btnCheck.disabled = false;
  if (keyInput) keyInput.disabled = false;
  return false;
}

function checkInput() {
  if (refreshBanUI()) return;

  const value = (keyInput?.value || "").trim();
  if (keyMsg) keyMsg.innerHTML = "";

  if (!value) {
    if (keyMsg) keyMsg.innerHTML = `<span class="err">Vui lòng nhập key</span>`;
    return;
  }

  sha256(value).then((h) => {
    if (h === ADMIN_CODE_HASH) {
      window.location.href = "huymythicvip36.html";
      return;
    }
    checkVipKey(value);
  });
}

function checkVipKey(value) {
  const db = loadDB(LS_KEYS);
  const found = db.find((x) => x.key === value);

  if (found) {
    localStorage.setItem(LS_ACCESS, "true");
    localStorage.setItem(LS_FAILS, "0");
    localStorage.removeItem(LS_BAN_UNTIL);

    if (keyMsg) keyMsg.innerHTML = `<span class="ok">✅ Key đúng! Đang vào VIP...</span>`;
    setTimeout(showVIP, 600);
    return;
  }

  let fails = Number(localStorage.getItem(LS_FAILS) || 0);
  fails++;
  localStorage.setItem(LS_FAILS, String(fails));

  const left = MAX_FAIL - fails;

  if (left <= 0) {
    const banUntil = Date.now() + BAN_MINUTES * 60 * 1000;
    localStorage.setItem(LS_BAN_UNTIL, String(banUntil));

    if (keyMsg)
      keyMsg.innerHTML = `<span class="err">❌ Sai quá ${MAX_FAIL} lần. Bị cấm ${BAN_MINUTES} phút!</span>`;
    if (keyInput) keyInput.value = "";
    refreshBanUI();
  } else {
    if (keyMsg)
      keyMsg.innerHTML = `<span class="err">❌ Bạn phải mua key để truy cập link VIP! (Còn ${left} lần)</span>`;
    if (keyInput) {
      keyInput.value = "";
      keyInput.focus();
    }
  }
}

function showVIP() {
  keyGate?.classList.add("hidden");
  vipPage?.classList.remove("hidden");
  renderApps();
}

btnLogout?.addEventListener("click", () => {
  localStorage.removeItem(LS_ACCESS);
  location.reload();
});

function renderApps() {
  if (!appList) return;

  const apps = loadDB(LS_APPS);

  if (apps.length === 0) {
    appList.innerHTML = `
      <div style="opacity:.75;text-align:center;padding:12px;">
        Chưa có app nào!
      </div>
    `;
    return;
  }

  appList.innerHTML = apps
    .map(
      (app) => `
      <div class="item neon">
        <img class="icon" src="${escapeHTML(app.icon || "https://via.placeholder.com/80")}" alt="App">
        <div class="info">
          <div class="name">${escapeHTML(app.name || "VIP App")}</div>
          <div class="desc">${escapeHTML(app.desc || "")}</div>
        </div>
        <button class="copyBtn" data-link="${escapeHTML(app.link || "")}">COPY</button>
      </div>
    `
    )
    .join("");
}

document.addEventListener("click", async (e) => {
  const btn = e.target.closest(".copyBtn");
  if (!btn) return;

  const link = btn.getAttribute("data-link") || "";
  if (!link) return;

  try {
    await navigator.clipboard.writeText(link);
    btn.innerText = "COPIED ✅";
    if (copyStatus) copyStatus.innerText = "COPIED ✅";

    setTimeout(() => {
      btn.innerText = "COPY";
      if (copyStatus) copyStatus.innerText = "READY";
    }, 900);
  } catch (err) {
    if (copyStatus) copyStatus.innerText = "COPY FAILED";
  }
});

function loadDB(storageName) {
  try {
    const raw = localStorage.getItem(storageName);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fileToIconBase64(file, size = 80, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, size, size);

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const base64 = canvas.toDataURL("image/jpeg", quality);
        resolve(base64);
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function buildAppObjectFromForm({
  name,
  desc,
  link,
  fileInputId = "appIconFile"
}) {
  const fileInput = document.getElementById(fileInputId);
  let iconData = "https://via.placeholder.com/80";

  if (fileInput && fileInput.files && fileInput.files[0]) {
    iconData = await fileToIconBase64(fileInput.files[0], 80, 0.85);
  }

  return {
    id: Date.now().toString(),
    name,
    desc,
    link,
    icon: iconData,
    created_at: new Date().toLocaleString()
  };
}