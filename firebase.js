
// Lightweight adapter to switch between Local (browser) and Cloud (Firebase) storage.

window.GreenStore = (function(){
  const LS_KEY = "greenhaven:data";
  const CFG_KEY = "greenhaven:config";
  const PASS_HASH = "greenhaven:passhash";

  const defaultData = { events: [], announcements: [], maintenance: [], contacts: [] };
  const cfg = JSON.parse(localStorage.getItem(CFG_KEY) || "{}");
  const state = {
    mode: cfg.mode || "local",
    firebase: cfg.firebase || null,
  };

  function saveConfig() {
    localStorage.setItem(CFG_KEY, JSON.stringify({ mode: state.mode, firebase: state.firebase }));
  }

  async function ensureFirebase(){
    if(state.mode !== "cloud") return null;
    if(!state.firebase || !state.firebase.apiKey){
      alert("Firebase config missing. Please fill Settings."); throw new Error("No Firebase config");
    }
    if(!window.firebase){
      // Load Firebase libs from CDN
      await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
      await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js");
      await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage-compat.js");
    }
    if(!firebase.apps.length){
      firebase.initializeApp(state.firebase);
    }
    return {
      db: firebase.firestore(),
      storage: firebase.storage()
    };
  }

  function loadScript(src){
    return new Promise((resolve, reject)=>{
      const s = document.createElement("script");
      s.src = src; s.onload=resolve; s.onerror=reject;
      document.head.appendChild(s);
    });
  }

  // Local mode helpers
  function readLocal(){
    const raw = localStorage.getItem(LS_KEY);
    if(!raw) return JSON.parse(JSON.stringify(defaultData));
    try { return JSON.parse(raw); } catch(e){ return JSON.parse(JSON.stringify(defaultData)); }
  }
  function writeLocal(data){
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }

  async function list(collection){
    if(state.mode === "local"){
      const data = readLocal();
      return data[collection] || [];
    } else {
      const { db } = await ensureFirebase();
      const snap = await db.collection(collection).orderBy("createdAt", "desc").get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  }

  async function add(collection, item){
    item.createdAt = Date.now();
    if(state.mode === "local"){
      const data = readLocal();
      if(!data[collection]) data[collection] = [];
      item.id = item.id || (collection + "_" + Math.random().toString(36).slice(2));
      data[collection].unshift(item);
      writeLocal(data);
      return item;
    } else {
      const { db } = await ensureFirebase();
      const ref = await db.collection(collection).add(item);
      return { id: ref.id, ...item };
    }
  }

  async function uploadImage(file){
    if(state.mode === "local"){
      // Base64 encode (for demo/dev)
      return await new Promise((resolve, reject)=>{
        const reader = new FileReader();
        reader.onload = ()=> resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    } else {
      const { storage } = await ensureFirebase();
      const path = "uploads/" + Date.now() + "_" + file.name.replace(/\s+/g,"-");
      const ref = storage.ref().child(path);
      await ref.put(file);
      return await ref.getDownloadURL();
    }
  }

  function getConfig(){ return { mode: state.mode, firebase: state.firebase }; }
  function setMode(mode){ state.mode = mode; saveConfig(); }
  function setFirebaseConfig(cfg){ state.firebase = cfg; saveConfig(); }

  // Admin passphrase hashing (client-side only; for production use real auth)
  async function setPassphrase(plain){
    const hash = await sha256(plain);
    localStorage.setItem(PASS_HASH, hash);
  }
  function getPassHash(){
    return localStorage.getItem(PASS_HASH) || "";
  }

  async function sha256(msg){
    const enc = new TextEncoder(); const data = enc.encode(msg);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("");
  }

  return { list, add, uploadImage, getConfig, setMode, setFirebaseConfig, setPassphrase, getPassHash, sha256 };
})();
