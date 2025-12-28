
const STORAGE_KEY = "bulut_ticket_app_v1";

const els = {
  form: document.getElementById("ticketForm"),
  fullName: document.getElementById("fullName"),
  phone: document.getElementById("phone"),
  category: document.getElementById("category"),
  priority: document.getElementById("priority"),
  address: document.getElementById("address"),
  description: document.getElementById("description"),

  tbody: document.getElementById("ticketTbody"),
  empty: document.getElementById("emptyState"),

  search: document.getElementById("search"),
  statusFilter: document.getElementById("statusFilter"),
  sortBy: document.getElementById("sortBy"),

  statTotal: document.getElementById("statTotal"),
  statOpen: document.getElementById("statOpen"),
  statDoing: document.getElementById("statDoing"),
  statDone: document.getElementById("statDone"),

  btnReset: document.getElementById("btnReset"),
  btnSeed: document.getElementById("btnSeed"),
  btnClear: document.getElementById("btnClear"),
  btnExport: document.getElementById("btnExport"),

  modalBackdrop: document.getElementById("modalBackdrop"),
  modalClose: document.getElementById("modalClose"),
  modalBody: document.getElementById("modalBody"),
  btnCopy: document.getElementById("btnCopy"),
  btnDelete: document.getElementById("btnDelete"),
  btnNextStatus: document.getElementById("btnNextStatus"),
};

let tickets = loadTickets();
let selectedId = null;

/* ---------- Helpers ---------- */

function uid(){
  // kısa ama benzersiz bir kod üret
  const a = Math.random().toString(16).slice(2, 8).toUpperCase();
  const b = Date.now().toString(16).slice(-6).toUpperCase();
  return `T-${a}${b}`;
}

function nowStr(){
  const d = new Date();
  const pad = (n)=> String(n).padStart(2,"0");
  return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function priorityWeight(p){
  // sıralama için ağırlık
  if(p === "Yüksek") return 3;
  if(p === "Orta") return 2;
  return 1;
}

function badgeClass(status){
  if(status === "Açık") return "badge b-open";
  if(status === "İşleniyor") return "badge b-doing";
  return "badge b-done";
}

function escapeHtml(str){
  return (str ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

/* ---------- Storage ---------- */

function saveTickets(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

function loadTickets(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return [];
    const parsed = JSON.parse(raw);
    if(!Array.isArray(parsed)) return [];
    return parsed;
  }catch(e){
    return [];
  }
}

/* ---------- CRUD ---------- */

function addTicket(data){
  const ticket = {
    id: uid(),
    fullName: data.fullName.trim(),
    phone: data.phone.trim(),
    category: data.category,
    priority: data.priority,
    address: data.address.trim(),
    description: data.description.trim(),
    status: "Açık",
    createdAt: nowStr(),
    createdAtTs: Date.now()
  };
  tickets.unshift(ticket);
  saveTickets();
  render();
}

function deleteTicket(id){
  tickets = tickets.filter(t => t.id !== id);
  saveTickets();
  render();
}

function nextStatus(current){
  if(current === "Açık") return "İşleniyor";
  if(current === "İşleniyor") return "Çözüldü";
  return "Çözüldü";
}

function updateStatus(id){
  const t = tickets.find(x => x.id === id);
  if(!t) return;
  t.status = nextStatus(t.status);
  saveTickets();
  render();
}

/* ---------- Filtering / Sorting ---------- */

function getFilteredTickets(){
  const q = els.search.value.trim().toLowerCase();
  const sf = els.statusFilter.value;

  let list = [...tickets];

  // filtre: durum
  if(sf !== "ALL"){
    list = list.filter(t => t.status === sf);
  }

  // arama
  if(q){
    list = list.filter(t => {
      const hay = `${t.id} ${t.fullName} ${t.category} ${t.priority} ${t.address} ${t.description} ${t.status}`.toLowerCase();
      return hay.includes(q);
    });
  }

  // sıralama
  const sortMode = els.sortBy.value;
  if(sortMode === "NEW"){
    list.sort((a,b) => b.createdAtTs - a.createdAtTs);
  }else if(sortMode === "OLD"){
    list.sort((a,b) => a.createdAtTs - b.createdAtTs);
  }else if(sortMode === "PRIORITY"){
    list.sort((a,b) => priorityWeight(b.priority) - priorityWeight(a.priority));
  }

  return list;
}

/* ---------- Render ---------- */

function render(){
  const list = getFilteredTickets();

  // empty state
  els.empty.style.display = list.length ? "none" : "block";

  // tbody
  els.tbody.innerHTML = list.map(t => `
    <tr>
      <td><strong>${escapeHtml(t.id)}</strong></td>
      <td>${escapeHtml(t.fullName)}</td>
      <td>${escapeHtml(t.category)}</td>
      <td>${escapeHtml(t.priority)}</td>
      <td><span class="${badgeClass(t.status)}">${escapeHtml(t.status)}</span></td>
      <td>${escapeHtml(t.createdAt)}</td>
      <td>
        <div class="row-actions">
          <button class="small-btn" data-act="detail" data-id="${t.id}">Detay</button>
          <button class="small-btn" data-act="status" data-id="${t.id}">Durum</button>
        </div>
      </td>
    </tr>
  `).join("");

  // stats
  const total = tickets.length;
  const open = tickets.filter(t => t.status === "Açık").length;
  const doing = tickets.filter(t => t.status === "İşleniyor").length;
  const done = tickets.filter(t => t.status === "Çözüldü").length;

  els.statTotal.textContent = total;
  els.statOpen.textContent = open;
  els.statDoing.textContent = doing;
  els.statDone.textContent = done;
}

/* ---------- Modal ---------- */

function openModal(id){
  const t = tickets.find(x => x.id === id);
  if(!t) return;

  selectedId = id;

  els.modalBody.innerHTML = `
    <div style="display:grid; gap:10px;">
      <div><strong>Kod:</strong> ${escapeHtml(t.id)}</div>
      <div><strong>Ad Soyad:</strong> ${escapeHtml(t.fullName)}</div>
      <div><strong>Telefon:</strong> ${escapeHtml(t.phone)}</div>
      <div><strong>Kategori:</strong> ${escapeHtml(t.category)}</div>
      <div><strong>Öncelik:</strong> ${escapeHtml(t.priority)}</div>
      <div><strong>Durum:</strong> <span class="${badgeClass(t.status)}">${escapeHtml(t.status)}</span></div>
      <div><strong>Tarih:</strong> ${escapeHtml(t.createdAt)}</div>
      <div><strong>Adres:</strong> ${escapeHtml(t.address)}</div>
      <div><strong>Açıklama:</strong><br/> ${escapeHtml(t.description)}</div>
      <div style="border-top:1px solid rgba(255,255,255,0.09); padding-top:10px; color:rgba(170,179,197,1); font-size:12px;">
        EC2 üzerinde Apache ile yayınlandığında bu sayfa internet üzerinden erişilebilir olur.
      </div>
    </div>
  `;

  els.modalBackdrop.style.display = "flex";
}

function closeModal(){
  els.modalBackdrop.style.display = "none";
  selectedId = null;
}

/* ---------- Export ---------- */

function exportJSON(){
  const data = {
    exportedAt: new Date().toISOString(),
    count: tickets.length,
    items: tickets
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "tickets-export.json";
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

/* ---------- Seed Data ---------- */

function seedData(){
  const demo = [
    {fullName:"Mehmet Kaya", phone:"0555 111 22 33", category:"Yol / Altyapı", priority:"Yüksek", address:"Merkez Mah. 12", description:"Yolda büyük bir çukur var, araçlar zarar görüyor."},
    {fullName:"Ayşe Demir", phone:"0532 444 55 66", category:"Çöp / Temizlik", priority:"Orta", address:"Bahçelievler Sok. 7", description:"Çöp konteyneri 3 gündür boşaltılmadı."},
    {fullName:"Ali Yıldız", phone:"0541 777 88 99", category:"Gürültü", priority:"Düşük", address:"Atatürk Cd. 45", description:"Gece geç saatlerde aşırı gürültü oluyor."},
  ];
  demo.forEach(d => addTicket(d));
}

/* ---------- Events ---------- */

els.form.addEventListener("submit", (e) => {
  e.preventDefault();

  const data = {
    fullName: els.fullName.value,
    phone: els.phone.value,
    category: els.category.value,
    priority: els.priority.value,
    address: els.address.value,
    description: els.description.value,
  };

  // basit validation
  if(!data.fullName || !data.phone || !data.category || !data.priority || !data.address || !data.description){
    alert("Lütfen tüm alanları doldurunuz.");
    return;
  }

  addTicket(data);
  els.form.reset();
});

els.btnReset.addEventListener("click", () => {
  els.form.reset();
  els.fullName.focus();
});

els.btnSeed.addEventListener("click", () => {
  seedData();
});

els.btnClear.addEventListener("click", () => {
  const ok = confirm("Tüm kayıtlar silinsin mi?");
  if(!ok) return;
  tickets = [];
  saveTickets();
  render();
});

els.btnExport.addEventListener("click", () => exportJSON());

els.search.addEventListener("input", () => render());
els.statusFilter.addEventListener("change", () => render());
els.sortBy.addEventListener("change", () => render());

els.tbody.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if(!btn) return;
  const act = btn.getAttribute("data-act");
  const id = btn.getAttribute("data-id");

  if(act === "detail") openModal(id);
  if(act === "status") updateStatus(id);
});

document.getElementById("modalClose").addEventListener("click", closeModal);
els.modalBackdrop.addEventListener("click", (e) => {
  if(e.target === els.modalBackdrop) closeModal();
});

els.btnDelete.addEventListener("click", () => {
  if(!selectedId) return;
  const ok = confirm("Bu ticket silinsin mi?");
  if(!ok) return;
  deleteTicket(selectedId);
  closeModal();
});

els.btnNextStatus.addEventListener("click", () => {
  if(!selectedId) return;
  updateStatus(selectedId);
  openModal(selectedId); // modal içini güncelle
});

els.btnCopy.addEventListener("click", async () => {
  if(!selectedId) return;
  const t = tickets.find(x => x.id === selectedId);
  if(!t) return;

  const text =
`Ticket Kod: ${t.id}
Ad Soyad: ${t.fullName}
Telefon: ${t.phone}
Kategori: ${t.category}
Öncelik: ${t.priority}
Durum: ${t.status}
Tarih: ${t.createdAt}
Adres: ${t.address}
Açıklama: ${t.description}`;

  try{
    await navigator.clipboard.writeText(text);
    alert("Kopyalandı ✅");
  }catch{
    alert("Kopyalama başarısız (tarayıcı izin vermedi).");
  }
});

/* İlk render */
render();
