
// Render lists on pages
async function renderHome(){
  const [events, anns, maint] = await Promise.all([
    GreenStore.list("events"),
    GreenStore.list("announcements"),
    GreenStore.list("maintenance"),
  ]);

  const q = (id)=>document.getElementById(id);
  if(q("quick-event")) q("quick-event").innerText = events[0]?.title || "No events yet.";
  if(q("quick-ann")) q("quick-ann").innerText = anns[0]?.title || "No announcements yet.";
  if(q("quick-maint")) q("quick-maint").innerText = maint[0]?.title || "No items yet.";

  function renderItems(containerId, arr, limit=4){
    const el = q(containerId);
    if(!el) return;
    el.innerHTML = arr.slice(0,limit).map(item => `
      <div class="item">
        <img class="thumb" src="${item.imageUrl || 'assets/leaf.svg'}" alt=""/>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${item.title || "Untitled"}</strong>
            ${item.date ? `<span class="badge">${new Date(item.date).toLocaleDateString()}</span>` : ""}
          </div>
          <div class="note">${(item.desc || "").slice(0,140)}</div>
        </div>
      </div>
    `).join("") || "<div class='note'>Nothing here yet.</div>";
  }

  renderItems("events-list", events);
  renderItems("announcements-list", anns);
  renderItems("maintenance-list", maint);
}

async function renderListPage(collection, containerId, filterText){
  const data = await GreenStore.list(collection);
  const list = document.getElementById(containerId);
  const filtered = (filterText? data.filter(d => JSON.stringify(d).toLowerCase().includes(filterText.toLowerCase())) : data);
  list.innerHTML = filtered.map(item => `
    <div class="card"><div class="card-body">
      <div class="item">
        <img class="thumb" src="${item.imageUrl || 'assets/leaf.svg'}" alt=""/>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center">
            <h3 style="margin:0">${item.title || "Untitled"}</h3>
            ${item.date ? `<span class="badge">${new Date(item.date).toLocaleDateString()}</span>` : ""}
          </div>
          ${item.role ? `<div class="note"><b>${item.role}</b></div>` : ""}
          <p>${(item.desc || "").replace(/\n/g,"<br/>")}</p>
          ${item.phone ? `<div class="note">☎ ${item.phone}</div>` : ""}
          ${item.email ? `<div class="note">✉ ${item.email}</div>` : ""}
        </div>
      </div>
    </div></div>
  `).join("") || "<div class='note'>Nothing here yet.</div>";
}

// Page router
document.addEventListener("DOMContentLoaded", () => {
  const path = location.pathname.split('/').pop() || "index.html";
  if(path === "index.html" || path === "") renderHome();
  if(path === "events.html") renderListPage("events", "events-page-list");
  if(path === "announcements.html") renderListPage("announcements", "announcements-page-list");
  if(path === "maintenance.html") renderListPage("maintenance", "maintenance-page-list");
  if(path === "contacts.html"){
    const search = document.getElementById("contact-search");
    const redraw = ()=> renderListPage("contacts", "contacts-page-list", search.value || "");
    search?.addEventListener("input", redraw);
    redraw();
  }
});
