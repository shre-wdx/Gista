/* Google sign-in and sync. Settings are in config.js */
let user = null, db = null, authReady = false, authError = "";
const online = location.protocol.startsWith("http");

function authBox() {
  if (!C.firebase.apiKey) return "<b>Sign-in is not switched on yet.</b><br>Your saves and Beats stay on this device for now.";
  if (!online) return "Sign-in works on the online link, not from a file.";
  const problem = authError ? `<div class="warn">${esc(authError)}</div>` : "";
  if (!authReady) return problem || "Checking sign-in…";
  if (user) return `${problem}Signed in as <b>${esc(user.displayName || user.email)}</b><br>${esc(user.email)}<br><button class="btn" id="out">Sign out</button>`;
  return `${problem}Sign in to keep your saved stories, likes and Beats on any device.<br><button class="btn" id="in">Continue with Google</button><br><small>By signing in, you agree that we store your name, email and choices, and use cookies (small data saved by the site). <a href="privacy.html"><u>Privacy</u></a></small>`;
}
function cloudSave() {
  if (user && db) db.collection("users").doc(user.uid).set(prefs).catch(e => { notice = "Couldn't sync your choices (" + (e.code || e.message) + ")."; render(); });
}
const addScript = url => new Promise((ok, no) => { const s = document.createElement("script"); s.src = url; s.onload = ok; s.onerror = no; document.head.append(s); });
function savePrefs() { Object.keys(prefs).forEach(k => keep(k, prefs[k])); }

async function onUser(u) {
  user = u; authReady = true;
  if (u) {
    keep("photo", u.photoURL || "");
    try {
      const cloud = (await db.collection("users").doc(u.uid).get()).data();
      if (cloud && load("synced", "") === u.uid && !dirty) Object.assign(prefs, cloud);
      else if (cloud) { /* first sign-in on this device: keep both sets */
        const links = new Set(prefs.saved.map(x => x.link));
        prefs.saved = [...prefs.saved, ...(cloud.saved || []).filter(x => !links.has(x.link))];
        ["likes", "outlets", "topics"].forEach(k => prefs[k] = [...new Set([...prefs[k], ...(cloud[k] || [])])]);
        prefs.icon = prefs.icon || cloud.icon || "";
      }
      savePrefs(); keep("synced", u.uid); cloudSave();
    } catch (e) { authError = "Signed in, but sync failed (" + (e.code || e.message) + "). Check the Firestore rules."; }
  } else keep("photo", "");
  avatar(); render();
}

if (C.firebase.apiKey && online) (async () => {
  try {
    for (const m of ["app", "auth", "firestore"]) await addScript(`https://www.gstatic.com/firebasejs/10.12.2/firebase-${m}-compat.js`);
    firebase.initializeApp(C.firebase); db = firebase.firestore();
    firebase.auth().onAuthStateChanged(onUser);
  } catch (e) { authError = "Couldn't reach Google sign-in. Check your connection and reload."; render(); }
})();

document.addEventListener("click", e => {
  if (e.target.id === "in" && !e.target.disabled && (e.target.disabled = true)) firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(() => track("sign_in")).catch(x => {
    const inApp = /WhatsApp|FBAN|FBAV|Instagram|; wv\)/.test(navigator.userAgent);
    authError = x.code === "auth/unauthorized-domain" ? "Add this site's address to Authorized domains in Firebase."
      : inApp ? "Open this page in Chrome to sign in." : "Sign-in failed (" + (x.code || x.message) + ").";
    render();
  });
  if (e.target.id === "out") firebase.auth().signOut().then(() => { ["saved", "likes", "outlets", "topics", "icon", "photo", "synced"].forEach(k => { try { localStorage.removeItem("gista_" + k) } catch (e) {} }); location.reload(); });
});

/* start the page */
avatar(); render(); refresh();
