
const DEFAULT_PASSPHRASE = "green-admin"; // change this after first login

function $(id){ return document.getElementById(id); }
function show(el){ el.classList.remove("hidden"); }
function hide(el){ el.classList.add("hidden"); }

async function ensureDefaultPass(){
  const hash = GreenStore.getPassHash();
  if(!hash){
    await GreenStore.setPassphrase(DEFAULT_PASSPHRASE);
  }
}

async function tryUnlock(){
  const pass = $("admin-pass").value || "";
  const [enteredHash, savedHash] = await Promise.all([GreenStore.sha256(pass), GreenStore.getPassHash()]);
  if(enteredHash === savedHash){
    $("auth-panel").style.display = "none";
    show($("console"));
  }else{
    alert("Incorrect passphrase.");
  }
}

// Tabs
function setupTabs(){
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach(t => t.addEventListener("click", ()=>{
    tabs.forEach(x => x.classList.remove("active"));
    t.classList.add("active");
    const name = t.dataset.tab;
    ["events","announcements","maintenance","contacts","settings"].forEach(id => {
      if(id===name) show($("tab-"+id)); else hide($("tab-"+id));
    });
  }));
}

// Posting helpers
async function fileToUrl(inputEl){
  const f = inputEl.files?.[0];
  if(!f) return "";
  return await GreenStore.uploadImage(f);
}

function val(id){ return $(id).value.trim(); }

async function postEvent(){
  const item = {
    title: val("event-title"),
    date: $("event-date").value ? new Date($("event-date").value).toISOString() : "",
    desc: val("event-desc"),
    imageUrl: await fileToUrl($("event-image"))
  };
  await GreenStore.add("events", item);
  alert("Event posted!");
  location.href = "events.html";
}

async function postAnnouncement(){
  const item = {
    title: val("ann-title"),
    desc: val("ann-desc"),
    imageUrl: await fileToUrl($("ann-image"))
  };
  await GreenStore.add("announcements", item);
  alert("Announcement posted!");
  location.href = "announcements.html";
}

async function postMaintenance(){
  const item = {
    title: val("maint-title"),
    date: $("maint-date").value ? new Date($("maint-date").value).toISOString() : "",
    desc: val("maint-desc"),
    imageUrl: await fileToUrl($("maint-image"))
  };
  await GreenStore.add("maintenance", item);
  alert("Maintenance posted!");
  location.href = "maintenance.html";
}

async function addContact(){
  const item = {
    title: val("contact-name"),
    role: val("contact-role"),
    phone: val("contact-phone"),
    email: val("contact-email"),
    desc: "",
    imageUrl: await fileToUrl($("contact-image"))
  };
  await GreenStore.add("contacts", item);
  alert("Contact added!");
  location.href = "contacts.html";
}

function bindAdminActions(){
  $("unlock-btn").addEventListener("click", tryUnlock);
  $("post-event").addEventListener("click", postEvent);
  $("post-ann").addEventListener("click", postAnnouncement);
  $("post-maint").addEventListener("click", postMaintenance);
  $("add-contact").addEventListener("click", addContact);
}

function loadSettingsUI(){
  const cfg = GreenStore.getConfig();
  $("storage-mode").value = cfg.mode || "local";
  const fb = cfg.firebase || {};
  $("fb-apiKey").value = fb.apiKey || "";
  $("fb-authDomain").value = fb.authDomain || "";
  $("fb-projectId").value = fb.projectId || "";
  $("fb-storageBucket").value = fb.storageBucket || "";
  $("fb-messagingSenderId").value = fb.messagingSenderId || "";
  $("fb-appId").value = fb.appId || "";
}

function bindSettings(){
  $("save-settings").addEventListener("click", ()=>{
    GreenStore.setMode($("storage-mode").value);
    alert("Saved storage mode. If set to Cloud, ensure Firebase config is filled.");
  });
  $("save-firebase").addEventListener("click", ()=>{
    GreenStore.setFirebaseConfig({
      apiKey: $("fb-apiKey").value.trim(),
      authDomain: $("fb-authDomain").value.trim(),
      projectId: $("fb-projectId").value.trim(),
      storageBucket: $("fb-storageBucket").value.trim(),
      messagingSenderId: $("fb-messagingSenderId").value.trim(),
      appId: $("fb-appId").value.trim(),
    });
    alert("Firebase config saved.");
  });
}

document.addEventListener("DOMContentLoaded", async ()=>{
  await ensureDefaultPass();
  setupTabs();
  bindAdminActions();
  bindSettings();
  loadSettingsUI();
});
