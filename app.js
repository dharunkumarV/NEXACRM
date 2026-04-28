/* ═══════════════════════════════════════════════
   NexaCRM — Frontend App (Node.js + SQLite Ready)
   API Base: http://localhost:8080/api
   ═══════════════════════════════════════════════ */

const API_BASE = 'http://localhost:8080/api';
let TOKEN = sessionStorage.getItem('nexacrm_token') || '';

/* ════════════════════════════════
   API HELPER
   ════════════════════════════════ */
async function api(method, endpoint, body = null, isFormData = false) {
  const headers = { Authorization: `Bearer ${TOKEN}` };
  if (!isFormData) headers['Content-Type'] = 'application/json';
  const options = { method, headers };
  if (body) options.body = isFormData ? body : JSON.stringify(body);
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, options);
    if (res.status === 204) return null;
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  } catch (err) {
    if (err.message === 'Failed to fetch') return null; // backend offline
    throw err;
  }
}

/* ════════════════════════════════
   DEMO DATA (used when backend offline)
   ════════════════════════════════ */
let demoClients = [
  { id:1, name:'Arjun Sharma',  email:'arjun@techcorp.in',       phone:'+91 98765 43210', company_name:'TechCorp India',       project_name:'E-Commerce Platform',         project_status:'In Progress', quotation_amount:150000, paid_amount:75000,  payment_status:'Partial', created_at:'2025-01-15' },
  { id:2, name:'Priya Nair',    email:'priya@startup.io',         phone:'+91 87654 32109', company_name:'StartupIO',            project_name:'Mobile App Development',      project_status:'Pending',     quotation_amount:80000,  paid_amount:0,      payment_status:'Due',     created_at:'2025-02-01' },
  { id:3, name:'Ravi Kumar',    email:'ravi@enterprise.com',      phone:'+91 76543 21098', company_name:'Enterprise Solutions', project_name:'ERP Integration',             project_status:'Completed',   quotation_amount:300000, paid_amount:300000, payment_status:'Paid',    created_at:'2025-02-18' },
  { id:4, name:'Meera Pillai',  email:'meera@cloudtech.co',       phone:'+91 65432 10987', company_name:'CloudTech',            project_name:'Cloud Migration',             project_status:'In Progress', quotation_amount:200000, paid_amount:120000, payment_status:'Partial', created_at:'2025-03-05' },
  { id:5, name:'Sanjay Patel',  email:'sanjay@digitalagency.com', phone:'+91 54321 09876', company_name:'Digital Agency',       project_name:'Digital Marketing Dashboard', project_status:'Completed',   quotation_amount:60000,  paid_amount:60000,  payment_status:'Paid',    created_at:'2025-03-20' },
  { id:6, name:'Kavitha Raj',   email:'kavitha@fintech.io',       phone:'+91 43210 98765', company_name:'FinTech Solutions',    project_name:'Payment Gateway Integration', project_status:'Pending',     quotation_amount:120000, paid_amount:0,      payment_status:'Due',     created_at:'2025-03-25' },
  { id:7, name:'Deepak Menon',  email:'deepak@healthtech.in',     phone:'+91 32109 87654', company_name:'HealthTech India',     project_name:'Hospital Management System',  project_status:'In Progress', quotation_amount:500000, paid_amount:250000, payment_status:'Partial', created_at:'2025-04-01' },
];
let demoNotes = [
  { id:1, client_id:1, client_name:'Arjun Sharma',  company_name:'TechCorp India',       text:'Client prefers weekly status updates. Follow up on payment by end of month.', created_at:'2025-01-22' },
  { id:2, client_id:2, client_name:'Priya Nair',    company_name:'StartupIO',            text:'Initial discovery call done. Awaiting signed agreement. Budget is flexible.', created_at:'2025-02-03' },
  { id:3, client_id:3, client_name:'Ravi Kumar',    company_name:'Enterprise Solutions', text:'Project delivered successfully. Client is very satisfied. Ask for referral.',  created_at:'2025-03-01' },
];
let demoDocs = [
  { id:1, client_id:1, client_name:'Arjun Sharma', company_name:'TechCorp India',       title:'PRD v1.0 - E-Commerce', file_name:'prd_ecommerce_v1.pdf',  file_type:'application/pdf',  uploaded_at:'2025-01-20' },
  { id:2, client_id:3, client_name:'Ravi Kumar',   company_name:'Enterprise Solutions', title:'ERP Requirements Doc',  file_name:'erp_requirements.docx', file_type:'application/docx', uploaded_at:'2025-02-25' },
];
let demoActivity = [
  { id:1, action:'Client Added',      detail:'Arjun Sharma from TechCorp India',             action_type:'client',  created_at:'2025-01-15 10:30:00' },
  { id:2, action:'File Uploaded',     detail:'"PRD v1.0" uploaded for E-Commerce project',   action_type:'file',    created_at:'2025-01-20 14:00:00' },
  { id:3, action:'Payment Updated',   detail:'₹75,000 received from TechCorp India',         action_type:'payment', created_at:'2025-01-22 11:00:00' },
  { id:4, action:'Client Added',      detail:'Priya Nair from StartupIO',                    action_type:'client',  created_at:'2025-02-01 09:00:00' },
  { id:5, action:'Project Completed', detail:'ERP Integration for Enterprise Solutions',      action_type:'project', created_at:'2025-03-01 17:00:00' },
  { id:6, action:'Payment Received',  detail:'₹3,00,000 fully paid by Enterprise Solutions', action_type:'payment', created_at:'2025-03-02 09:30:00' },
];

let demoMode   = false;
let demoNextId = 8;
let currentPage      = 'dashboard';
let editingClientId  = null;
let selectedDocFile  = null;
let allClients       = [];

/* ════════════════════════════════
   AUTH
   ════════════════════════════════ */
async function handleLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl  = document.getElementById('loginError');
  if (!email || !password) { errorEl.textContent = 'Please enter username and password.'; errorEl.classList.remove('hidden'); return; }

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const data = await res.json();
      TOKEN = data.token;
      sessionStorage.setItem('nexacrm_token', TOKEN);
      sessionStorage.setItem('nexacrm_role', data.role);
      sessionStorage.setItem('nexacrm_name', data.name);
      if (data.clientId) sessionStorage.setItem('nexacrm_clientId', data.clientId);
      demoMode = false;
      errorEl.classList.add('hidden');
      if (data.role === 'client') {
        showClientPortal(data);
      } else {
        sessionStorage.setItem('nexacrm_auth', 'true');
        showApp();
      }
    } else {
      const err = await res.json();
      errorEl.textContent = err.message || 'Invalid credentials.';
      errorEl.classList.remove('hidden');
    }
  } catch {
    // Backend offline — demo mode
    if (email === 'admin@gmail.com' && password === 'admin') {
      demoMode = true;
      sessionStorage.setItem('nexacrm_auth', 'demo');
      sessionStorage.setItem('nexacrm_role', 'admin');
      errorEl.classList.add('hidden');
      showApp();
    } else {
      // Demo client login check
      const demoClient = demoClients.find(c => c.name.toLowerCase().split(' ')[0] === email.toLowerCase());
      if (demoClient && password === demoClient.name.toLowerCase().split(' ')[0] + '123') {
        demoMode = true;
        sessionStorage.setItem('nexacrm_auth', 'demo-client');
        sessionStorage.setItem('nexacrm_clientId', demoClient.id);
        sessionStorage.setItem('nexacrm_role', 'client');
        sessionStorage.setItem('nexacrm_name', demoClient.name);
        errorEl.classList.add('hidden');
        showClientPortal({ name: demoClient.name, clientId: demoClient.id });
      } else {
        errorEl.textContent = 'Backend offline. Admin: admin@gmail.com / admin';
        errorEl.classList.remove('hidden');
      }
    }
  }
}

/* ════════════════════════════════
   CLIENT PORTAL
   ════════════════════════════════ */
async function showClientPortal(data) {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('app').classList.add('hidden');
  document.getElementById('clientPortal').classList.remove('hidden');
  document.getElementById('clientWelcomeName').textContent = `👋 ${data.name}`;
  await loadClientPortalData(data.clientId || sessionStorage.getItem('nexacrm_clientId'));
}

async function loadClientPortalData(clientId) {
  let client, notes, documents;

  if (demoMode) {
    client    = demoClients.find(c => c.id == clientId);
    notes     = demoNotes.filter(n => n.client_id == clientId);
    documents = demoDocs.filter(d => d.client_id == clientId);
  } else {
    const data = await api('GET', '/client/dashboard');
    if (!data) return;
    client    = data.client;
    notes     = data.notes;
    documents = data.documents;
  }

  if (!client) return;

  // Avatar & Hero
  document.getElementById('clientPortalAvatar').textContent  = client.name.charAt(0).toUpperCase();
  document.getElementById('clientPortalName').textContent    = client.name;
  document.getElementById('clientPortalCompany').textContent = client.company_name || '—';
  document.getElementById('clientPortalStatus').innerHTML    = statusBadge(client.project_status);
  document.getElementById('clientPortalPayment').innerHTML   = paymentBadge(client.payment_status);

  // Stats
  const remaining = (client.quotation_amount||0) - (client.paid_amount||0);
  const pct = client.quotation_amount > 0 ? Math.round((client.paid_amount/client.quotation_amount)*100) : 0;
  document.getElementById('clientPortalStats').innerHTML = `
    <div class="pstat-card"><div class="pstat-label">Total Quotation</div><div class="pstat-value" style="color:var(--c1)">₹${(client.quotation_amount||0).toLocaleString('en-IN')}</div></div>
    <div class="pstat-card"><div class="pstat-label">Amount Paid</div><div class="pstat-value" style="color:var(--c2)">₹${(client.paid_amount||0).toLocaleString('en-IN')}</div></div>
    <div class="pstat-card"><div class="pstat-label">Remaining</div><div class="pstat-value" style="color:var(--c3)">₹${remaining.toLocaleString('en-IN')}</div></div>
    <div class="pstat-card"><div class="pstat-label">Paid</div><div class="pstat-value" style="color:var(--c4)">${pct}%</div></div>`;

  // Personal info
  document.getElementById('clientPortalInfo').innerHTML = `
    <div class="pinfo-row"><span class="pinfo-label">Full Name</span><span class="pinfo-value">${client.name}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Email</span><span class="pinfo-value">${client.email}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Phone</span><span class="pinfo-value">${client.phone||'—'}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Company</span><span class="pinfo-value">${client.company_name||'—'}</span></div>`;

  // Project
  document.getElementById('clientPortalProject').innerHTML = `
    <div class="pinfo-row"><span class="pinfo-label">Project</span><span class="pinfo-value">${client.project_name||'—'}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Status</span><span class="pinfo-value">${statusBadge(client.project_status)}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Payment</span><span class="pinfo-value">${paymentBadge(client.payment_status)}</span></div>`;
  document.getElementById('clientPortalPct').textContent  = pct + '%';
  document.getElementById('clientPortalBar').style.width  = pct + '%';
  document.getElementById('clientPortalBar').style.background = pct>=100?'var(--c2)':pct>=50?'var(--c1)':'var(--c3)';

  // Notes
  document.getElementById('clientPortalNotes').innerHTML = notes.length
    ? notes.map(n=>`<div class="pnote-item"><div class="pnote-text">${n.text}</div><div class="pnote-time">🕐 ${formatDate(n.created_at)}</div></div>`).join('')
    : `<div class="pempty">No notes yet</div>`;

  // Docs
  // Messages for client
  const clientMsgs = demoMode ? demoMessages.filter(m=>m.client_id==clientId) : [];
  const msgSection = document.getElementById('clientPortalNotes');

  // Add send message box to client portal
  const msgBox = document.getElementById('clientMsgBox');

  document.getElementById('clientPortalDocs').innerHTML = documents.length
    ? documents.map(d=>`<div class="pdoc-item"><span>${(d.file_type||'').includes('pdf')?'📄':'📝'} ${d.title}</span><span class="pdoc-date">${formatDate(d.uploaded_at)}</span></div>`).join('')
    : `<div class="pempty">No documents uploaded</div>`;
  // Load messages
  await loadClientMessages(clientId);
}

async function loadClientMessages(clientId) {
  const msgs = demoMode ? demoMessages.filter(m=>m.client_id==clientId) : (await api('GET',`/messages/${clientId}`)||[]);
  const body = document.getElementById('clientMsgBody');
  if (!body) return;
  body.innerHTML = msgs.length
    ? msgs.map(m=>`
        <div class="msg-bubble-wrap ${m.sender==='admin'?'received':'sent'}">
          <div class="msg-bubble ${m.sender==='admin'?'bubble-received':'bubble-sent'}">
            ${m.content}
            <div class="msg-time">${formatDate(m.created_at)}</div>
          </div>
        </div>`).join('')
    : '<div class="pempty">No messages yet. Send a message to your team!</div>';
  body.scrollTop = body.scrollHeight;
}

async function sendClientMessage() {
  const input   = document.getElementById('clientMsgInput');
  const content = input?.value.trim();
  const clientId = parseInt(sessionStorage.getItem('nexacrm_clientId'));
  if (!content || !clientId) return;
  if (demoMode) {
    demoMessages.push({id:demoMessages.length+1,client_id:clientId,sender:'client',content,created_at:new Date().toISOString()});
  } else {
    await api('POST','/messages',{client_id:clientId,content});
  }
  input.value='';
  await loadClientMessages(clientId);
  updateSidebarBadges();
}

function handleClientLogout() {
  TOKEN = '';
  sessionStorage.clear();
  document.getElementById('clientPortal').classList.add('hidden');
  document.getElementById('clientLoginPage').classList.remove('hidden');
  document.getElementById('clientLoginUsername').value='';
  document.getElementById('clientLoginPassword').value='';
}

function showApp() {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  if (demoMode) showToast('🔶 Demo Mode — run backend for real data', 'info');
  initApp();
}

function handleLogout() {
  TOKEN = '';
  sessionStorage.clear();
  document.getElementById('app').classList.add('hidden');
  document.getElementById('clientPortal').classList.add('hidden');
  document.getElementById('loginPage').classList.remove('hidden');
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPassword').value = '';
}

function checkAuth() {
  const auth = sessionStorage.getItem('nexacrm_auth');
  const role = sessionStorage.getItem('nexacrm_role');
  if (auth === 'true' && role === 'admin')  { demoMode = false; showApp(); }
  else if (auth === 'demo' && role === 'admin') { demoMode = true; showApp(); }
  else if (auth === 'demo-client' && role === 'client') {
    demoMode = true;
    showClientPortal({ name: sessionStorage.getItem('nexacrm_name'), clientId: sessionStorage.getItem('nexacrm_clientId') });
  }
}

/* ════════════════════════════════
   INIT
   ════════════════════════════════ */
function initApp() { updateTopbarDate(); navigate('dashboard'); updateSidebarBadges(); }

function updateSidebarBadges() {
  ['badgeEnquiries','badgeMessages','badgeClients'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function updateTopbarDate() {
  document.getElementById('topbarDate').textContent =
    new Date().toLocaleDateString('en-IN', { weekday:'short', day:'2-digit', month:'short', year:'numeric' });
}

/* ════════════════════════════════
   PASSWORD SHOW / HIDE
   ════════════════════════════════ */
function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

/* ════════════════════════════════
   DARK / LIGHT MODE TOGGLE
   ════════════════════════════════ */
function toggleTheme() {
  const isLight = document.body.classList.toggle('light-mode');
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = isLight ? '☀️' : '🌙';
  localStorage.setItem('nexacrm_theme', isLight ? 'light' : 'dark');
  // Redraw charts with new theme colors
  if (currentPage === 'dashboard') {
    setTimeout(() => drawDashboardCharts(allClients.length ? allClients : demoClients), 100);
  }
}

function initTheme() {
  const saved = localStorage.getItem('nexacrm_theme');
  const btn   = document.getElementById('themeToggle');
  if (saved === 'light') {
    document.body.classList.add('light-mode');
    if (btn) btn.textContent = '☀️';
  } else {
    document.body.classList.remove('light-mode');
    if (btn) btn.textContent = '🌙';
  }
}

/* ════════════════════════════════
   NAVIGATION
   ════════════════════════════════ */
const PAGE_TITLES = { dashboard:'Dashboard', clients:'Clients', enquiries:'Enquiries', enquiryform:'Public Enquiry Form', messages:'Messages', payments:'Payments', invoice:'Invoice Generator', timeline:'Project Timeline', ratings:'Ratings & Feedback', documents:'Documents', notes:'Notes', activity:'Activity Log', clientprofile:'Client Profile' };

function showSpinner() {
  const s = document.getElementById('pageSpinner');
  if (s) s.classList.remove('hidden');
}
function hideSpinner() {
  const s = document.getElementById('pageSpinner');
  if (s) s.classList.add('hidden');
}

function navigate(page) {
  document.getElementById('sidebar').classList.remove('open');

  // Remove active from all nav items and children
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-child').forEach(el => el.classList.remove('child-active'));

  // Highlight correct item
  const singleItem = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (singleItem) singleItem.classList.add('active');

  const childItem = document.querySelector(`.nav-child[data-page="${page}"]`);
  if (childItem) {
    childItem.classList.add('child-active');
    openGroupForPage(page);
  }
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  document.getElementById('pageTitle').textContent = PAGE_TITLES[page];
  currentPage = page;
  showSpinner();
  const loader = ({ dashboard:loadDashboard, clients:loadClients, enquiries:loadEnquiries, enquiryform:loadEnquiryForm, messages:loadMessages, payments:loadPayments, invoice:loadInvoicePage, timeline:loadTimelinePage, ratings:loadRatings, documents:loadDocuments, notes:loadNotes, activity:loadActivity })[page];
  if (loader) {
    Promise.resolve(loader()).finally(() => setTimeout(hideSpinner, 300));
  } else {
    hideSpinner();
  }
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

/* ════════════════════════════════
   COLLAPSIBLE NAV GROUPS
   ════════════════════════════════ */
function toggleGroup(groupId) {
  const children = document.getElementById(groupId);
  const arrowId  = 'arrow' + groupId.replace('group','');
  const arrow    = document.getElementById(arrowId);
  const parent   = children.previousElementSibling;

  const isOpen = !children.classList.contains('hidden');

  if (isOpen) {
    // Close
    children.style.maxHeight = children.scrollHeight + 'px';
    requestAnimationFrame(() => {
      children.style.maxHeight = '0px';
      children.style.opacity   = '0';
    });
    setTimeout(() => children.classList.add('hidden'), 280);
    arrow.classList.remove('arrow-open');
    parent.classList.remove('nav-parent-active');
  } else {
    // Open
    children.classList.remove('hidden');
    children.style.maxHeight = '0px';
    children.style.opacity   = '0';
    requestAnimationFrame(() => {
      children.style.maxHeight = children.scrollHeight + 'px';
      children.style.opacity   = '1';
    });
    arrow.classList.add('arrow-open');
    parent.classList.add('nav-parent-active');
  }
}

function openGroupForPage(page) {
  const pageGroupMap = {
    enquiries:   'groupEnquiries',
    enquiryform: 'groupEnquiries',
    timeline:    'groupProjects',
    documents:   'groupProjects',
    payments:    'groupFinance',
    invoice:     'groupFinance',
    ratings:     'groupFinance',
    messages:    'groupComm',
    notes:       'groupComm',
  };
  const groupId = pageGroupMap[page];
  if (groupId) {
    const el = document.getElementById(groupId);
    if (el && el.classList.contains('hidden')) {
      toggleGroup(groupId);
    }
  }
}

/* ════════════════════════════════
   DASHBOARD
   ════════════════════════════════ */
async function loadDashboard() {
  let stats, clients;
  if (demoMode) {
    clients = demoClients;
    stats   = { totalClients:clients.length, totalRevenue:clients.reduce((s,c)=>s+c.paid_amount,0), pendingPayments:clients.reduce((s,c)=>s+(c.quotation_amount-c.paid_amount),0), activeProjects:clients.filter(c=>c.project_status==='In Progress').length };
  } else {
    [stats, clients] = await Promise.all([ api('GET','/clients/dashboard-stats'), api('GET','/clients') ]);
    clients = clients || [];
  }
  if (!stats) return;
  const el = document.getElementById('dashDate');
  if (el) el.textContent = new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  animateNumber('statClients', stats.totalClients);
  animateNumber('statRevenue', stats.totalRevenue, true);
  animateNumber('statPending', stats.pendingPayments, true);
  animateNumber('statActive',  stats.activeProjects);
  // Draw charts after short delay
  setTimeout(() => drawDashboardCharts(clients || demoClients), 300);
  // Update sidebar badges
  updateSidebarBadges();
}

/* Chart.js instances */
let revenueChartInst = null, statusChartInst = null, paymentChartInst = null;

function drawDashboardCharts(clients) {
  const isDark = !document.body.classList.contains('light-mode');
  const gridColor  = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const labelColor = isDark ? '#7a8099' : '#6b7280';
  const fontFamily = "'DM Sans', sans-serif";

  Chart.defaults.font.family = fontFamily;
  Chart.defaults.color = labelColor;

  // Destroy old charts
  if (revenueChartInst)  { revenueChartInst.destroy();  revenueChartInst  = null; }
  if (statusChartInst)   { statusChartInst.destroy();   statusChartInst   = null; }
  if (paymentChartInst)  { paymentChartInst.destroy();  paymentChartInst  = null; }

  // 1 — Revenue Bar Chart
  const rCtx = document.getElementById('revenueChart');
  if (rCtx) {
    const labels = clients.map(c => c.name.split(' ')[0]);
    revenueChartInst = new Chart(rCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Quotation', data: clients.map(c=>c.quotation_amount||0), backgroundColor: 'rgba(108,99,255,0.5)', borderColor: '#6c63ff', borderWidth: 2, borderRadius: 6 },
          { label: 'Paid',      data: clients.map(c=>c.paid_amount||0),      backgroundColor: 'rgba(0,212,170,0.5)',  borderColor: '#00d4aa', borderWidth: 2, borderRadius: 6 },
        ]
      },
      options: { responsive:true, plugins:{ legend:{ position:'bottom', labels:{ boxWidth:12, padding:16 } } }, scales:{ x:{ grid:{ color:gridColor } }, y:{ grid:{ color:gridColor }, ticks:{ callback: v=>'₹'+Number(v).toLocaleString('en-IN') } } } }
    });
  }

  // 2 — Project Status Doughnut
  const sCtx = document.getElementById('statusChart');
  if (sCtx) {
    const pending   = clients.filter(c=>c.project_status==='Pending').length;
    const inProg    = clients.filter(c=>c.project_status==='In Progress').length;
    const completed = clients.filter(c=>c.project_status==='Completed').length;
    statusChartInst = new Chart(sCtx, {
      type: 'doughnut',
      data: {
        labels: ['Pending','In Progress','Completed'],
        datasets: [{ data:[pending,inProg,completed], backgroundColor:['#ffb347','#6c63ff','#00d4aa'], borderWidth:0, hoverOffset:8 }]
      },
      options: { responsive:true, cutout:'65%', plugins:{ legend:{ position:'bottom', labels:{ boxWidth:12, padding:16 } } } }
    });
  }

  // 3 — Payment Status Doughnut
  const pCtx = document.getElementById('paymentChart');
  if (pCtx) {
    const paid    = clients.filter(c=>c.payment_status==='Paid').length;
    const partial = clients.filter(c=>c.payment_status==='Partial').length;
    const due     = clients.filter(c=>c.payment_status==='Due').length;
    paymentChartInst = new Chart(pCtx, {
      type: 'doughnut',
      data: {
        labels: ['Paid','Partial','Due'],
        datasets: [{ data:[paid,partial,due], backgroundColor:['#00d4aa','#ffb347','#ff6b6b'], borderWidth:0, hoverOffset:8 }]
      },
      options: { responsive:true, cutout:'65%', plugins:{ legend:{ position:'bottom', labels:{ boxWidth:12, padding:16 } } } }
    });
  }
}

function animateNumber(id, target, currency=false) {
  const el=document.getElementById(id); let cur=0; const step=target/40;
  const t=setInterval(()=>{ cur=Math.min(cur+step,target); el.textContent=currency?`₹${Math.round(cur).toLocaleString('en-IN')}`:Math.round(cur); if(cur>=target)clearInterval(t); },20);
}

/* ════════════════════════════════
   CLIENTS
   ════════════════════════════════ */
async function loadClients() {
  allClients = demoMode ? [...demoClients] : (await api('GET','/clients')||[]);
  renderClientsTable(allClients);
}

function renderClientsTable(data) {
  const tbody = document.getElementById('clientsTbody');
  if (!data.length) { tbody.innerHTML=`<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">◉</div><div class="empty-state-text">No clients found</div></div></td></tr>`; return; }
  tbody.innerHTML = data.map((c,i)=>`
    <tr class="client-row" onclick="openClientProfile(${c.id})" title="Click to view ${c.name}'s profile">
      <td class="row-num">${String(i+1).padStart(2,'0')}</td>
      <td><strong style="color:var(--text-primary)">${c.name}</strong></td>
      <td>${c.email}</td>
      <td>${c.phone||'—'}</td>
      <td class="action-icons" onclick="event.stopPropagation()">
        <span class="icon-btn icon-dashboard" title="Client Dashboard" onclick="openClientProfile(${c.id})">🏠</span>
        <span class="icon-btn icon-view"       title="View Details"     onclick="openViewModal(${c.id})">👁</span>
        <span class="icon-btn icon-edit"       title="Edit Client"      onclick="openClientModal(${c.id})">✏️</span>
        <span class="icon-btn icon-delete"     title="Delete Client"    onclick="deleteClient(${c.id})">🗑️</span>
      </td>
    </tr>`).join('');
}

/* ════════════════════════════════
   VIEW MODAL
   ════════════════════════════════ */
let viewingClientId = null;

function openViewModal(id) {
  viewingClientId = id;
  const c = allClients.find(x => x.id === id);
  document.getElementById('vName').textContent          = c.name || '—';
  document.getElementById('vEmail').textContent         = c.email || '—';
  document.getElementById('vPhone').textContent         = c.phone || '—';
  document.getElementById('vCompany').textContent       = c.company_name || '—';
  document.getElementById('vProject').textContent       = c.project_name || '—';
  document.getElementById('vProjectStatus').innerHTML   = statusBadge(c.project_status);
  document.getElementById('vQuotation').textContent     = '₹' + (c.quotation_amount||0).toLocaleString('en-IN');
  document.getElementById('vPaid').textContent          = '₹' + (c.paid_amount||0).toLocaleString('en-IN');
  document.getElementById('vRemaining').textContent     = '₹' + ((c.quotation_amount||0)-(c.paid_amount||0)).toLocaleString('en-IN');
  document.getElementById('vPaymentStatus').innerHTML   = paymentBadge(c.payment_status);
  document.getElementById('vCreated').textContent       = c.created_at || '—';
  document.getElementById('viewModal').classList.remove('hidden');
}

function closeViewModal() {
  document.getElementById('viewModal').classList.add('hidden');
  viewingClientId = null;
}

function editFromView() {
  closeViewModal();
  openClientModal(viewingClientId);
}

function deleteFromView() {
  closeViewModal();
  deleteClient(viewingClientId);
}

function filterClients() {
  const search=document.getElementById('clientSearch').value.toLowerCase(), statusF=document.getElementById('clientFilter').value, payF=document.getElementById('paymentFilter').value;
  renderClientsTable(allClients.filter(c=>
    (!search||[c.name,c.company_name,c.email,c.project_name].some(v=>(v||'').toLowerCase().includes(search)))&&
    (!statusF||c.project_status===statusF)&&(!payF||c.payment_status===payF)));
}

function openClientModal(id=null) {
  editingClientId=id;
  document.getElementById('clientModalTitle').textContent=id?'Edit Client':'Add New Client';
  if (id) {
    const c=allClients.find(x=>x.id===id);
    document.getElementById('clientId').value=c.id; document.getElementById('fName').value=c.name; document.getElementById('fEmail').value=c.email;
    document.getElementById('fPhone').value=c.phone||''; document.getElementById('fCompany').value=c.company_name||''; document.getElementById('fProject').value=c.project_name||'';
    document.getElementById('fProjectStatus').value=c.project_status; document.getElementById('fQuotation').value=c.quotation_amount; document.getElementById('fPaid').value=c.paid_amount; document.getElementById('fPaymentStatus').value=c.payment_status;
    document.getElementById('fUsername').value=c.client_username||''; document.getElementById('fClientPassword').value=c.client_password||'';
  } else {
    ['clientId','fName','fEmail','fPhone','fCompany','fProject','fQuotation','fPaid','fUsername','fClientPassword'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('fProjectStatus').value='Pending'; document.getElementById('fPaymentStatus').value='Due';
  }
  document.getElementById('clientModal').classList.remove('hidden');
}

function closeClientModal() { document.getElementById('clientModal').classList.add('hidden'); editingClientId=null; }

async function saveClient() {
  const name=document.getElementById('fName').value.trim(), email=document.getElementById('fEmail').value.trim();
  if (!name||!email) { showToast('Name and Email are required.','error'); return; }
  const payload={ name, email, phone:document.getElementById('fPhone').value.trim(), company_name:document.getElementById('fCompany').value.trim(), project_name:document.getElementById('fProject').value.trim(), project_status:document.getElementById('fProjectStatus').value, quotation_amount:parseFloat(document.getElementById('fQuotation').value)||0, paid_amount:parseFloat(document.getElementById('fPaid').value)||0, payment_status:document.getElementById('fPaymentStatus').value, client_username:document.getElementById('fUsername').value.trim()||name.toLowerCase().split(' ')[0], client_password:document.getElementById('fClientPassword').value.trim()||name.toLowerCase().split(' ')[0]+'123' };
  try {
    if (demoMode) {
      if (editingClientId) { const idx=demoClients.findIndex(c=>c.id===editingClientId); demoClients[idx]={...demoClients[idx],...payload}; }
      else { demoClients.push({id:demoNextId++,...payload,created_at:new Date().toISOString().split('T')[0]}); }
      demoActivity.push({id:demoActivity.length+1,action:editingClientId?'Client Updated':'Client Added',detail:`${name} from ${payload.company_name}`,action_type:'client',created_at:new Date().toISOString()});
    } else {
      editingClientId ? await api('PUT',`/clients/${editingClientId}`,payload) : await api('POST','/clients',payload);
    }
    showToast(editingClientId?'Client updated!':'Client added!','success');
    closeClientModal();
    // Clear all form fields after save
    ['clientId','fName','fEmail','fPhone','fCompany','fProject','fQuotation','fPaid','fUsername','fClientPassword'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
    document.getElementById('fProjectStatus').value='Pending';
    document.getElementById('fPaymentStatus').value='Due';
    await loadClients();
    updateSidebarBadges();
    if (currentPage==='dashboard') loadDashboard();
  } catch(err) { showToast(err.message,'error'); }
}

async function deleteClient(id) {
  const c=allClients.find(x=>x.id===id);
  if (!confirm(`Delete client "${c.name}"?`)) return;
  try {
    if (demoMode) { demoClients=demoClients.filter(x=>x.id!==id); demoActivity.push({id:demoActivity.length+1,action:'Client Deleted',detail:`${c.name} removed`,action_type:'client',created_at:new Date().toISOString()}); }
    else await api('DELETE',`/clients/${id}`);
    showToast('Client deleted.','info'); await loadClients(); updateSidebarBadges();
  } catch(err) { showToast(err.message,'error'); }
}

function exportCSV() {
  const headers=['Name','Email','Phone','Company','Project','Status','Payment Status','Quotation','Paid','Remaining'];
  const rows=allClients.map(c=>[c.name,c.email,c.phone,c.company_name,c.project_name,c.project_status,c.payment_status,c.quotation_amount,c.paid_amount,(c.quotation_amount-c.paid_amount)]);
  const csv=[headers,...rows].map(r=>r.map(v=>`"${v||''}"`).join(',')).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download=`nexacrm_${new Date().toISOString().split('T')[0]}.csv`; a.click();
  showToast('CSV exported!','success');
}

/* ════════════════════════════════
   PAYMENTS
   ════════════════════════════════ */
async function loadPayments() {
  const clients=demoMode?demoClients:(await api('GET','/clients')||[]);
  allClients=clients;
  const totalQ=clients.reduce((s,c)=>s+(c.quotation_amount||0),0), totalPaid=clients.reduce((s,c)=>s+(c.paid_amount||0),0);
  document.getElementById('paymentsSummary').innerHTML=`
    <div class="pay-sum-card"><div class="pay-sum-label">Total Quotation</div><div class="pay-sum-value" style="color:var(--c1)">₹${totalQ.toLocaleString('en-IN')}</div></div>
    <div class="pay-sum-card"><div class="pay-sum-label">Total Collected</div><div class="pay-sum-value" style="color:var(--c2)">₹${totalPaid.toLocaleString('en-IN')}</div></div>
    <div class="pay-sum-card"><div class="pay-sum-label">Total Pending</div><div class="pay-sum-value" style="color:var(--c3)">₹${(totalQ-totalPaid).toLocaleString('en-IN')}</div></div>`;
  document.getElementById('paymentsTbody').innerHTML=clients.map((c,i)=>`
    <tr>
      <td class="row-num">${String(i+1).padStart(2,'0')}</td><td><strong style="color:var(--text-primary)">${c.name}</strong></td><td>${c.project_name||'—'}</td>
      <td>₹${(c.quotation_amount||0).toLocaleString('en-IN')}</td><td>₹${(c.paid_amount||0).toLocaleString('en-IN')}</td><td>₹${((c.quotation_amount||0)-(c.paid_amount||0)).toLocaleString('en-IN')}</td>
      <td>${paymentBadge(c.payment_status)}</td><td><button class="btn-sm" onclick="openPaymentModal(${c.id})">Update →</button></td>
    </tr>`).join('');
}

function openPaymentModal(clientId) {
  const c=allClients.find(x=>x.id===clientId);
  document.getElementById('payClientId').value=clientId; document.getElementById('payPaidAmount').value=c.paid_amount; document.getElementById('payStatus').value=c.payment_status;
  document.getElementById('paymentModal').classList.remove('hidden');
}
function closePaymentModal() { document.getElementById('paymentModal').classList.add('hidden'); }

async function savePayment() {
  const cid=parseInt(document.getElementById('payClientId').value), paid=parseFloat(document.getElementById('payPaidAmount').value)||0, status=document.getElementById('payStatus').value;
  try {
    if (demoMode) { const idx=demoClients.findIndex(x=>x.id===cid); demoClients[idx].paid_amount=paid; demoClients[idx].payment_status=status; demoActivity.push({id:demoActivity.length+1,action:'Payment Updated',detail:`₹${paid.toLocaleString('en-IN')} for ${demoClients[idx].name}`,action_type:'payment',created_at:new Date().toISOString()}); }
    else { const c=allClients.find(x=>x.id===cid); await api('PUT',`/clients/${cid}`,{...c,paid_amount:paid,payment_status:status}); }
    showToast('Payment updated!','success'); closePaymentModal(); loadPayments();
  } catch(err) { showToast(err.message,'error'); }
}

/* ════════════════════════════════
   DOCUMENTS
   ════════════════════════════════ */
async function loadDocuments() {
  const docs=demoMode?demoDocs:(await api('GET','/documents')||[]);
  const grid=document.getElementById('docGrid');
  if (!docs.length) { grid.innerHTML=`<div class="empty-state"><div class="empty-state-icon">▣</div><div class="empty-state-text">No documents uploaded yet</div></div>`; return; }
  grid.innerHTML=docs.map(d=>`
    <div class="doc-card">
      <div class="doc-icon">${(d.file_type||'').includes('pdf')?'📄':'📝'}</div>
      <div class="doc-title">${d.title}</div>
      <div class="doc-client">👤 ${d.client_name||'Unknown'} — ${d.company_name||''}</div>
      <div class="doc-date">📅 ${formatDate(d.uploaded_at)}</div>
      <div class="doc-actions"><button class="btn-download" onclick="downloadDoc(${d.id})">⬇ Download</button><button class="btn-delete" onclick="deleteDoc(${d.id})">✕</button></div>
    </div>`).join('');
}

async function openDocModal() {
  const clients=demoMode?demoClients:(await api('GET','/clients')||[]);
  document.getElementById('docClientId').innerHTML=clients.map(c=>`<option value="${c.id}">${c.name} — ${c.company_name||''}</option>`).join('');
  document.getElementById('docTitle').value=''; document.getElementById('fileDropLabel').textContent='📎 Click to select file'; selectedDocFile=null;
  document.getElementById('docModal').classList.remove('hidden');
}
function closeDocModal() { document.getElementById('docModal').classList.add('hidden'); }
function onFileSelect(e) { const f=e.target.files[0]; if(f){selectedDocFile=f;document.getElementById('fileDropLabel').textContent=`✅ ${f.name}`;} }

async function uploadDoc() {
  const clientId=document.getElementById('docClientId').value, title=document.getElementById('docTitle').value.trim();
  if (!title||!selectedDocFile) { showToast('Please fill title and select a file.','error'); return; }
  try {
    if (demoMode) {
      const client=demoClients.find(c=>c.id==clientId);
      demoDocs.push({id:demoDocs.length+1,client_id:parseInt(clientId),client_name:client?.name||'',company_name:client?.company_name||'',title,file_name:selectedDocFile.name,file_type:selectedDocFile.type,uploaded_at:new Date().toISOString()});
      demoActivity.push({id:demoActivity.length+1,action:'File Uploaded',detail:`"${title}" uploaded`,action_type:'file',created_at:new Date().toISOString()});
    } else {
      const fd=new FormData(); fd.append('clientId',clientId); fd.append('title',title); fd.append('file',selectedDocFile);
      await api('POST','/documents/upload',fd,true);
    }
    showToast('Document uploaded!','success'); closeDocModal(); loadDocuments();
  } catch(err) { showToast(err.message,'error'); }
}

function downloadDoc(id) {
  if (demoMode) { showToast('Start backend to enable real downloads.','info'); return; }
  window.open(`${API_BASE}/documents/${id}/download`,`_blank`);
}

async function deleteDoc(id) {
  if (!confirm('Delete this document?')) return;
  if (demoMode) { demoDocs=demoDocs.filter(d=>d.id!==id); }
  else await api('DELETE',`/documents/${id}`);
  showToast('Document deleted.','info'); loadDocuments();
}

/* ════════════════════════════════
   NOTES
   ════════════════════════════════ */
async function loadNotes() {
  const notes=demoMode?[...demoNotes].reverse():(await api('GET','/notes')||[]);
  const container=document.getElementById('notesContainer');
  if (!notes.length) { container.innerHTML=`<div class="empty-state"><div class="empty-state-icon">◧</div><div class="empty-state-text">No notes added yet</div></div>`; return; }
  container.innerHTML=notes.map(n=>`
    <div class="note-card">
      <div class="note-client">📌 ${n.client_name||'Client'} — ${n.company_name||''}</div>
      <div class="note-text">${n.text}</div>
      <div class="note-time">🕐 ${formatDate(n.created_at)}</div>
    </div>`).join('');
}

async function openNoteModal() {
  const clients=demoMode?demoClients:(await api('GET','/clients')||[]);
  document.getElementById('noteClientId').innerHTML=clients.map(c=>`<option value="${c.id}">${c.name} — ${c.company_name||''}</option>`).join('');
  document.getElementById('noteText').value='';
  document.getElementById('noteModal').classList.remove('hidden');
}
function closeNoteModal() { document.getElementById('noteModal').classList.add('hidden'); }

async function saveNote() {
  const clientId=parseInt(document.getElementById('noteClientId').value), text=document.getElementById('noteText').value.trim();
  if (!text) { showToast('Please write a note.','error'); return; }
  try {
    if (demoMode) {
      const client=demoClients.find(c=>c.id===clientId);
      demoNotes.push({id:demoNotes.length+1,client_id:clientId,client_name:client?.name||'',company_name:client?.company_name||'',text,created_at:new Date().toISOString()});
    } else { await api('POST','/notes',{clientId,text}); }
    showToast('Note saved!','success'); closeNoteModal(); loadNotes();
  } catch(err) { showToast(err.message,'error'); }
}

/* ════════════════════════════════
   ACTIVITY LOG
   ════════════════════════════════ */
async function loadActivity() {
  const logs=demoMode?[...demoActivity].reverse():(await api('GET','/activity')||[]);
  const container=document.getElementById('activityFull');
  if (!logs.length) { container.innerHTML=`<div class="empty-state"><div class="empty-state-icon">◌</div><div class="empty-state-text">No activity yet</div></div>`; return; }
  container.innerHTML=logs.map(a=>`
    <div class="activity-entry">
      <div class="act-icon-wrap" style="background:${activityColor(a.action_type)}22;color:${activityColor(a.action_type)}">${activityIcon(a.action_type)}</div>
      <div class="act-body">
        <div class="act-action">${a.action} — <span style="color:var(--text-secondary);font-weight:400">${a.detail}</span></div>
        <div class="act-time">${formatDate(a.created_at)}</div>
      </div>
    </div>`).join('');
}


/* ════════════════════════════════
   CLIENT PROFILE PAGE
   ════════════════════════════════ */
let currentProfileClientId = null;

async function openClientProfile(id) {
  currentProfileClientId = id;
  navigate('clientprofile');
  const c = allClients.find(x => x.id === id) || (await api('GET', `/clients/${id}`));
  if (!c) return;

  // Avatar initial
  document.getElementById('profileAvatar').textContent = c.name.charAt(0).toUpperCase();

  // Hero info
  document.getElementById('profileName').textContent    = c.name;
  document.getElementById('profileCompany').textContent = c.company_name || 'No Company';
  document.getElementById('profileStatusBadge').innerHTML = statusBadge(c.project_status);
  document.getElementById('profilePayBadge').innerHTML    = paymentBadge(c.payment_status);

  // Stats row
  const remaining = (c.quotation_amount||0) - (c.paid_amount||0);
  const pct = c.quotation_amount > 0 ? Math.round((c.paid_amount / c.quotation_amount) * 100) : 0;
  document.getElementById('profileStats').innerHTML = `
    <div class="pstat-card">
      <div class="pstat-label">Total Quotation</div>
      <div class="pstat-value" style="color:var(--c1)">₹${(c.quotation_amount||0).toLocaleString('en-IN')}</div>
    </div>
    <div class="pstat-card">
      <div class="pstat-label">Amount Paid</div>
      <div class="pstat-value" style="color:var(--c2)">₹${(c.paid_amount||0).toLocaleString('en-IN')}</div>
    </div>
    <div class="pstat-card">
      <div class="pstat-label">Remaining</div>
      <div class="pstat-value" style="color:var(--c3)">₹${remaining.toLocaleString('en-IN')}</div>
    </div>
    <div class="pstat-card">
      <div class="pstat-label">Paid</div>
      <div class="pstat-value" style="color:var(--c4)">${pct}%</div>
    </div>`;

  // Personal info list
  document.getElementById('profileInfoList').innerHTML = `
    <div class="pinfo-row"><span class="pinfo-label">Full Name</span><span class="pinfo-value">${c.name}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Email</span><span class="pinfo-value">${c.email}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Phone</span><span class="pinfo-value">${c.phone||'—'}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Company</span><span class="pinfo-value">${c.company_name||'—'}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Client Since</span><span class="pinfo-value">${c.created_at||'—'}</span></div>`;

  // Project info
  document.getElementById('profileProjectList').innerHTML = `
    <div class="pinfo-row"><span class="pinfo-label">Project</span><span class="pinfo-value">${c.project_name||'—'}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Status</span><span class="pinfo-value">${statusBadge(c.project_status)}</span></div>
    <div class="pinfo-row"><span class="pinfo-label">Payment</span><span class="pinfo-value">${paymentBadge(c.payment_status)}</span></div>`;

  // Progress bar
  document.getElementById('profileProgressPct').textContent  = pct + '%';
  document.getElementById('profileProgressFill').style.width = pct + '%';
  document.getElementById('profileProgressFill').style.background =
    pct >= 100 ? 'var(--c2)' : pct >= 50 ? 'var(--c1)' : 'var(--c3)';

  // Notes
  const allNotes = demoMode ? demoNotes : (await api('GET', '/notes') || []);
  const clientNotes = allNotes.filter(n => n.client_id === id);
  document.getElementById('profileNotesList').innerHTML = clientNotes.length
    ? clientNotes.map(n => `
        <div class="pnote-item">
          <div class="pnote-text">${n.text}</div>
          <div class="pnote-time">🕐 ${formatDate(n.created_at)}</div>
        </div>`).join('')
    : `<div class="pempty">No notes yet</div>`;

  // Documents
  const allDocs = demoMode ? demoDocs : (await api('GET', '/documents') || []);
  const clientDocs = allDocs.filter(d => d.client_id === id);
  document.getElementById('profileDocsList').innerHTML = clientDocs.length
    ? clientDocs.map(d => `
        <div class="pdoc-item">
          <span>${(d.file_type||'').includes('pdf') ? '📄' : '📝'} ${d.title}</span>
          <span class="pdoc-date">${formatDate(d.uploaded_at)}</span>
        </div>`).join('')
    : `<div class="pempty">No documents uploaded</div>`;

  // Activity
  const allAct = demoMode ? [...demoActivity].reverse() : (await api('GET', '/activity') || []);
  const clientAct = allAct.filter(a => a.detail && a.detail.toLowerCase().includes(c.name.toLowerCase())).slice(0, 5);
  document.getElementById('profileActivityList').innerHTML = clientAct.length
    ? clientAct.map(a => `
        <div class="pact-item">
          <span class="pact-dot" style="background:${activityColor(a.action_type)}"></span>
          <div>
            <div class="pact-action">${a.action}</div>
            <div class="pact-time">${formatDate(a.created_at)}</div>
          </div>
        </div>`).join('')
    : `<div class="pempty">No activity recorded</div>`;
}

function editCurrentClient() {
  closeViewModal();
  openClientModal(currentProfileClientId);
}

function deleteCurrentClient() {
  deleteClient(currentProfileClientId);
  navigate('clients');
}

function printClientProfile() {
  const c = allClients.find(x=>x.id===currentProfileClientId) || demoClients.find(x=>x.id===currentProfileClientId);
  if (!c) return;
  const remaining = (c.quotation_amount||0)-(c.paid_amount||0);
  const pct = c.quotation_amount>0?Math.round(c.paid_amount/c.quotation_amount*100):0;
  const win = window.open('','_blank');
  win.document.write(`<html><head><title>Client Profile — ${c.name}</title>
  <style>
    body{font-family:sans-serif;padding:40px;color:#1a1e2e;background:#fff;max-width:800px;margin:0 auto}
    h1{color:#6c63ff;font-size:24px;margin-bottom:4px}
    .sub{color:#888;font-size:14px;margin-bottom:28px}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:28px}
    .stat{background:#f5f6fa;padding:16px;border-radius:8px;text-align:center}
    .stat-val{font-size:20px;font-weight:800;color:#6c63ff}
    .stat-lbl{font-size:11px;color:#888;margin-top:4px;text-transform:uppercase}
    table{width:100%;border-collapse:collapse;margin-bottom:24px}
    th{background:#6c63ff;color:#fff;padding:10px 14px;text-align:left;font-size:13px}
    td{padding:10px 14px;border-bottom:1px solid #eee;font-size:13px;color:#555}
    .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:#eef0ff;color:#6c63ff}
    .progress-bar{height:10px;background:#eee;border-radius:5px;overflow:hidden;margin-top:6px}
    .progress-fill{height:100%;background:#6c63ff;border-radius:5px}
    .footer{text-align:center;color:#aaa;font-size:12px;margin-top:40px;border-top:1px solid #eee;padding-top:16px}
  </style></head><body>
  <h1>${c.name}</h1>
  <div class="sub">${c.company_name||''} • Generated on ${new Date().toLocaleDateString('en-IN')}</div>
  <div class="stats">
    <div class="stat"><div class="stat-val">₹${(c.quotation_amount||0).toLocaleString('en-IN')}</div><div class="stat-lbl">Quotation</div></div>
    <div class="stat"><div class="stat-val">₹${(c.paid_amount||0).toLocaleString('en-IN')}</div><div class="stat-lbl">Paid</div></div>
    <div class="stat"><div class="stat-val">₹${remaining.toLocaleString('en-IN')}</div><div class="stat-lbl">Remaining</div></div>
    <div class="stat"><div class="stat-val">${pct}%</div><div class="stat-lbl">Progress</div></div>
  </div>
  <table>
    <tr><th colspan="2">Client Information</th></tr>
    <tr><td>Full Name</td><td>${c.name}</td></tr>
    <tr><td>Email</td><td>${c.email}</td></tr>
    <tr><td>Phone</td><td>${c.phone||'—'}</td></tr>
    <tr><td>Company</td><td>${c.company_name||'—'}</td></tr>
    <tr><td>Project</td><td>${c.project_name||'—'}</td></tr>
    <tr><td>Project Status</td><td><span class="badge">${c.project_status}</span></td></tr>
    <tr><td>Payment Status</td><td><span class="badge">${c.payment_status}</span></td></tr>
    <tr><td>Client Since</td><td>${c.created_at||'—'}</td></tr>
  </table>
  <div style="margin-bottom:8px;font-weight:600;font-size:13px">Payment Progress</div>
  <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
  <div class="footer">Printed from NexaCRM • Confidential</div>
  </body></html>`);
  win.document.close();
  setTimeout(()=>win.print(),500);
  showToast('Profile opened for printing!','success');
}

function openNoteForClient() {
  populateClientDropdown('noteClientId');
  document.getElementById('noteClientId').value = currentProfileClientId;
  document.getElementById('noteText').value = '';
  document.getElementById('noteModal').classList.remove('hidden');
}

function openDocForClient() {
  populateClientDropdown('docClientId');
  document.getElementById('docClientId').value = currentProfileClientId;
  document.getElementById('docTitle').value = '';
  document.getElementById('fileDropLabel').textContent = '📎 Click to select file';
  selectedDocFile = null;
  document.getElementById('docModal').classList.remove('hidden');
}


/* ════════════════════════════════
   ENQUIRIES
   ════════════════════════════════ */
let enquiries = [
  { id:1, name:'Rohit Verma',   email:'rohit@gmail.com',  phone:'+91 99887 76655', service:'Mobile App',         message:'Need a food delivery app', status:'New',       created_at:'2025-04-01' },
  { id:2, name:'Sneha Pillai',  email:'sneha@yahoo.com',  phone:'+91 88776 65544', service:'Website Design',     message:'Portfolio website needed',  status:'Contacted', created_at:'2025-04-05' },
  { id:3, name:'Anil Gupta',    email:'anil@corp.com',    phone:'+91 77665 54433', service:'ERP Software',       message:'Inventory management system',status:'New',      created_at:'2025-04-10' },
];
let demoEnqNextId = 4;

async function loadEnquiries() {
  const data = demoMode ? enquiries : (await api('GET','/enquiries')||[]);
  const tbody = document.getElementById('enquiriesTbody');
  if (!data.length) { tbody.innerHTML=`<tr><td colspan="8"><div class="empty-state"><div class="empty-state-icon">◐</div><div class="empty-state-text">No enquiries yet</div></div></td></tr>`; return; }
  tbody.innerHTML = data.map((e,i)=>`
    <tr>
      <td class="row-num">${String(i+1).padStart(2,'0')}</td>
      <td><strong style="color:var(--text-primary)">${e.name}</strong></td>
      <td>${e.email||'—'}</td>
      <td>${e.phone||'—'}</td>
      <td>${e.service||'—'}</td>
      <td>${enquiryBadge(e.status)}</td>
      <td>${formatDate(e.created_at)}</td>
      <td class="action-icons">
        <span class="icon-btn icon-edit"   title="Edit"   onclick="openEnquiryModal(${e.id})">✏️</span>
        <span class="icon-btn icon-delete" title="Delete" onclick="deleteEnquiry(${e.id})">🗑️</span>
      </td>
    </tr>`).join('');
}

function enquiryBadge(s) {
  const map = { New:'due', Contacted:'partial', Converted:'completed', Closed:'progress' };
  return `<span class="badge badge-${map[s]||'due'}">${s}</span>`;
}

let editingEnquiryId = null;
function openEnquiryModal(id=null) {
  editingEnquiryId = id;
  if (id) {
    const e = enquiries.find(x=>x.id===id) || {};
    document.getElementById('eqName').value    = e.name||'';
    document.getElementById('eqEmail').value   = e.email||'';
    document.getElementById('eqPhone').value   = e.phone||'';
    document.getElementById('eqService').value = e.service||'';
    document.getElementById('eqStatus').value  = e.status||'New';
    document.getElementById('eqMessage').value = e.message||'';
  } else {
    ['eqName','eqEmail','eqPhone','eqService','eqMessage'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('eqStatus').value='New';
  }
  document.getElementById('enquiryModal').classList.remove('hidden');
}
function closeEnquiryModal() { document.getElementById('enquiryModal').classList.add('hidden'); editingEnquiryId=null; }

async function saveEnquiry() {
  const name = document.getElementById('eqName').value.trim();
  if (!name) { showToast('Name is required','error'); return; }
  const payload = { name, email:document.getElementById('eqEmail').value.trim(), phone:document.getElementById('eqPhone').value.trim(), service:document.getElementById('eqService').value.trim(), message:document.getElementById('eqMessage').value.trim(), status:document.getElementById('eqStatus').value };
  try {
    if (demoMode) {
      if (editingEnquiryId) { const idx=enquiries.findIndex(e=>e.id===editingEnquiryId); enquiries[idx]={...enquiries[idx],...payload}; }
      else { enquiries.push({id:demoEnqNextId++,...payload,created_at:new Date().toISOString().split('T')[0]}); }
    } else {
      editingEnquiryId ? await api('PUT',`/enquiries/${editingEnquiryId}`,payload) : await api('POST','/enquiries',payload);
    }
    showToast(editingEnquiryId?'Enquiry updated!':'Enquiry saved!','success');
    closeEnquiryModal(); loadEnquiries(); updateSidebarBadges();
  } catch(err) { showToast(err.message,'error'); }
}

async function deleteEnquiry(id) {
  if (!confirm('Delete this enquiry?')) return;
  if (demoMode) { enquiries=enquiries.filter(e=>e.id!==id); }
  else await api('DELETE',`/enquiries/${id}`);
  showToast('Enquiry deleted','info'); loadEnquiries(); updateSidebarBadges();
}

/* ════════════════════════════════
   MESSAGES
   ════════════════════════════════ */
let demoMessages = [
  { id:1, client_id:1, sender:'client', content:'Hello! When will my project be ready?', created_at:'2025-04-20 10:00:00' },
  { id:2, client_id:1, sender:'admin',  content:'Hi Arjun! Your project is 60% complete. Expected delivery in 2 weeks.', created_at:'2025-04-20 10:30:00' },
  { id:3, client_id:2, sender:'client', content:'Can I see the project mockup?', created_at:'2025-04-21 09:00:00' },
];
let activeMsgClientId = null;

async function loadMessages() {
  const clients = demoMode ? demoClients : (await api('GET','/clients')||[]);
  const list = document.getElementById('msgClientList');
  list.innerHTML = clients.map(c=>`
    <div class="msg-client-item ${activeMsgClientId===c.id?'active':''}" onclick="openChat(event,${c.id},'${c.name}')">
      <div class="msg-client-avatar">${c.name.charAt(0)}</div>
      <div class="msg-client-info">
        <div class="msg-client-name">${c.name}</div>
        <div class="msg-client-company">${c.company_name||'—'}</div>
      </div>
    </div>`).join('');
}

async function openChat(event, clientId, clientName) {
  activeMsgClientId = clientId;
  // Highlight selected
  document.querySelectorAll('.msg-client-item').forEach(el=>el.classList.remove('active'));
  if (event?.currentTarget) event.currentTarget.classList.add('active');

  const msgs = demoMode ? demoMessages.filter(m=>m.client_id===clientId) : (await api('GET',`/messages/${clientId}`)||[]);
  const chatArea = document.getElementById('msgChatArea');
  chatArea.innerHTML = `
    <div class="msg-chat-header">
      <div class="msg-chat-avatar">${clientName.charAt(0)}</div>
      <div>
        <div class="msg-chat-name">${clientName}</div>
        <div class="msg-chat-status">● Online</div>
      </div>
    </div>
    <div class="msg-chat-body" id="msgChatBody">
      ${msgs.length ? msgs.map(m=>`
        <div class="msg-bubble-wrap ${m.sender==='admin'?'sent':'received'}">
          <div class="msg-bubble ${m.sender==='admin'?'bubble-sent':'bubble-received'}">
            ${m.content}
            <div class="msg-time">${formatDate(m.created_at)}</div>
          </div>
        </div>`).join('') : '<div class="pempty" style="margin-top:40px">No messages yet. Start the conversation!</div>'}
    </div>
    <div class="msg-input-area">
      <input type="text" id="msgInput" placeholder="Type a message…" onkeypress="if(event.key==='Enter')sendMessage()"/>
      <button class="btn-send" onclick="sendMessage()">Send ➤</button>
    </div>`;
  // Scroll to bottom
  setTimeout(()=>{ const b=document.getElementById('msgChatBody'); if(b){ b.style.scrollBehavior='smooth'; b.scrollTop=b.scrollHeight; } }, 150);
}

async function sendMessage() {
  const input = document.getElementById('msgInput');
  const content = input?.value.trim();
  if (!content || !activeMsgClientId) return;
  try {
    if (demoMode) {
      demoMessages.push({id:demoMessages.length+1, client_id:activeMsgClientId, sender:'admin', content, created_at:new Date().toISOString()});
    } else {
      await api('POST','/messages',{client_id:activeMsgClientId, content});
    }
    input.value='';
    await openChat(null, activeMsgClientId, document.querySelector('.msg-chat-name')?.textContent||'Client');
    updateSidebarBadges();
  } catch(err) { showToast(err.message,'error'); }
}

/* ════════════════════════════════
   CLIENT LOGIN (separate page)
   ════════════════════════════════ */
async function handleClientLogin() {
  const username = document.getElementById('clientLoginUsername').value.trim();
  const password = document.getElementById('clientLoginPassword').value;
  const errorEl  = document.getElementById('clientLoginError');
  if (!username||!password) { errorEl.textContent='Please enter username and password.'; errorEl.classList.remove('hidden'); return; }
  try {
    const res = await fetch(`${API_BASE}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:username,password})});
    if (res.ok) {
      const data = await res.json();
      if (data.role !== 'client') { errorEl.textContent='Please use Admin Login for admin access.'; errorEl.classList.remove('hidden'); return; }
      TOKEN = data.token;
      sessionStorage.setItem('nexacrm_token',TOKEN);
      sessionStorage.setItem('nexacrm_role','client');
      sessionStorage.setItem('nexacrm_name',data.name);
      sessionStorage.setItem('nexacrm_clientId',data.clientId);
      demoMode = false;
      errorEl.classList.add('hidden');
      document.getElementById('clientLoginPage').classList.add('hidden');
      showClientPortal(data);
    } else {
      const err = await res.json();
      errorEl.textContent = err.message||'Invalid credentials.';
      errorEl.classList.remove('hidden');
    }
  } catch {
    // Demo client login
    const demoClient = demoClients.find(c=>c.name.toLowerCase().split(' ')[0]===username.toLowerCase());
    if (demoClient && password===demoClient.name.toLowerCase().split(' ')[0]+'123') {
      demoMode=true;
      sessionStorage.setItem('nexacrm_auth','demo-client');
      sessionStorage.setItem('nexacrm_role','client');
      sessionStorage.setItem('nexacrm_name',demoClient.name);
      sessionStorage.setItem('nexacrm_clientId',demoClient.id);
      errorEl.classList.add('hidden');
      document.getElementById('clientLoginPage').classList.add('hidden');
      showClientPortal({name:demoClient.name,clientId:demoClient.id});
    } else {
      errorEl.textContent='Backend offline or invalid credentials.';
      errorEl.classList.remove('hidden');
    }
  }
}

function showClientLoginPage() {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('app').classList.add('hidden');
  document.getElementById('clientPortal').classList.add('hidden');
  document.getElementById('clientLoginPage').classList.remove('hidden');
}

function showAdminLogin() {
  document.getElementById('clientLoginPage').classList.add('hidden');
  document.getElementById('loginPage').classList.remove('hidden');
}

/* ════════════════════════════════
   HELPERS
   ════════════════════════════════ */
function statusBadge(s) { return `<span class="badge badge-${{Pending:'pending','In Progress':'progress',Completed:'completed'}[s]||'pending'}">${s}</span>`; }
function paymentBadge(s) { return `<span class="badge badge-${{Paid:'paid',Partial:'partial',Due:'due'}[s]||'due'}">${s}</span>`; }
function activityColor(t) { return {client:'#6c63ff',payment:'#00d4aa',file:'#ffb347',project:'#ff6b6b'}[t]||'#7a8099'; }
function activityIcon(t)  { return {client:'◉',payment:'◎',file:'▣',project:'◈'}[t]||'◌'; }
function formatDate(ts)   { if(!ts)return'—'; return new Date(ts).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}); }

/* ════════════════════════════════
   TOAST
   ════════════════════════════════ */
let toastTimeout;
function showToast(msg, type='info') {
  const toast=document.getElementById('toast'), icons={success:'✅',error:'❌',info:'ℹ️'};
  toast.innerHTML=`${icons[type]} ${msg}`; toast.className=`toast ${type}`; toast.classList.remove('hidden');
  clearTimeout(toastTimeout); toastTimeout=setTimeout(()=>toast.classList.add('hidden'),3500);
}

/* ════════════════════════════════
   KEYBOARD
   ════════════════════════════════ */
document.addEventListener('keydown', e => {
  if (e.key==='Escape') { document.querySelectorAll('.modal-overlay').forEach(m=>m.classList.add('hidden')); document.getElementById('sidebar').classList.remove('open'); }
  if (e.key==='Enter'&&!document.getElementById('loginPage').classList.contains('hidden')) handleLogin();
});


/* ════════════════════════════════
   INVOICE GENERATOR
   ════════════════════════════════ */
async function loadInvoicePage() {
  const clients = demoMode ? demoClients : (await api('GET','/clients')||[]);
  const sel = document.getElementById('invClientId');
  sel.innerHTML = clients.map(c=>`<option value="${c.id}">${c.name} — ${c.company_name||''}</option>`).join('');
  // Set default date
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('invDate').value = today;
  const due = new Date(); due.setDate(due.getDate()+30);
  document.getElementById('invDueDate').value = due.toISOString().split('T')[0];
  // Auto invoice number
  document.getElementById('invNumber').value = 'INV-' + String(Date.now()).slice(-4);
  previewInvoice();
}

function previewInvoice() {
  const cid = parseInt(document.getElementById('invClientId')?.value);
  const c   = (demoMode ? demoClients : allClients).find(x=>x.id===cid);
  if (!c) return;
  const invNum  = document.getElementById('invNumber')?.value || 'INV-001';
  const invDate = document.getElementById('invDate')?.value   || '—';
  const invDue  = document.getElementById('invDueDate')?.value|| '—';
  const notes   = document.getElementById('invNotes')?.value  || '';
  const remaining = (c.quotation_amount||0) - (c.paid_amount||0);
  const preview = document.getElementById('invoicePreview');
  if (!preview) return;
  preview.innerHTML = `
    <div class="invoice-doc" id="invoiceDoc">
      <div class="inv-header">
        <div class="inv-company-info">
          <div class="inv-company-name">Roriri Software Solutions</div>
          <div class="inv-company-details">contact@roriri.com | +91 98765 43210</div>
        </div>
        <div class="inv-meta">
          <div class="inv-title">INVOICE</div>
          <div class="inv-number">${invNum}</div>
        </div>
      </div>
      <div class="inv-dates-row">
        <div><span class="inv-label">Invoice Date:</span> ${invDate}</div>
        <div><span class="inv-label">Due Date:</span> ${invDue}</div>
      </div>
      <div class="inv-bill-to">
        <div class="inv-label">BILL TO</div>
        <div class="inv-client-name">${c.name}</div>
        <div class="inv-client-detail">${c.company_name||''}</div>
        <div class="inv-client-detail">${c.email}</div>
        <div class="inv-client-detail">${c.phone||''}</div>
      </div>
      <table class="inv-table">
        <thead><tr><th>Description</th><th>Amount</th></tr></thead>
        <tbody>
          <tr><td>${c.project_name||'Project Services'}</td><td>₹${(c.quotation_amount||0).toLocaleString('en-IN')}</td></tr>
          <tr class="inv-paid-row"><td>Amount Paid</td><td>- ₹${(c.paid_amount||0).toLocaleString('en-IN')}</td></tr>
        </tbody>
      </table>
      <div class="inv-total-row">
        <span>Balance Due</span>
        <span class="inv-total-amount">₹${remaining.toLocaleString('en-IN')}</span>
      </div>
      <div class="inv-status-badge">${c.payment_status === 'Paid' ? '✅ PAID IN FULL' : c.payment_status === 'Partial' ? '⚠ PARTIALLY PAID' : '🔴 PAYMENT DUE'}</div>
      ${notes ? `<div class="inv-notes"><div class="inv-label">NOTES</div><div>${notes}</div></div>` : ''}
      <div class="inv-footer">Thank you for your business! 🙏</div>
    </div>`;
}

function downloadInvoice() {
  const doc = document.getElementById('invoiceDoc');
  if (!doc) { showToast('Please select a client first','error'); return; }
  // Print as PDF
  const win = window.open('','_blank');
  win.document.write(`<html><head><title>Invoice</title>
    <style>
      body{font-family:sans-serif;padding:40px;color:#1a1e2e;background:#fff}
      .inv-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:30px;padding-bottom:20px;border-bottom:3px solid #6c63ff}
      .inv-company-name{font-size:22px;font-weight:800;color:#6c63ff}
      .inv-company-details{color:#666;font-size:13px;margin-top:4px}
      .inv-title{font-size:28px;font-weight:800;color:#1a1e2e;text-align:right}
      .inv-number{color:#6c63ff;font-size:14px;text-align:right}
      .inv-dates-row{display:flex;gap:40px;margin-bottom:24px;color:#555;font-size:14px}
      .inv-label{font-weight:700;color:#1a1e2e;font-size:11px;text-transform:uppercase;letter-spacing:0.5px}
      .inv-bill-to{background:#f5f6fa;padding:16px;border-radius:8px;margin-bottom:24px}
      .inv-client-name{font-size:18px;font-weight:700;margin:6px 0 4px}
      .inv-client-detail{color:#555;font-size:13px}
      .inv-table{width:100%;border-collapse:collapse;margin-bottom:16px}
      .inv-table th{background:#6c63ff;color:#fff;padding:10px 16px;text-align:left;font-size:13px}
      .inv-table td{padding:12px 16px;border-bottom:1px solid #eee;font-size:14px}
      .inv-paid-row td{color:#00875a}
      .inv-total-row{display:flex;justify-content:space-between;padding:16px;background:#1a1e2e;color:#fff;border-radius:8px;font-weight:700;font-size:18px;margin-bottom:16px}
      .inv-status-badge{text-align:center;padding:10px;font-weight:700;font-size:14px;background:#f0f2f8;border-radius:8px;margin-bottom:16px}
      .inv-notes{padding:16px;border:1px solid #eee;border-radius:8px;font-size:13px;color:#555;margin-bottom:16px}
      .inv-footer{text-align:center;color:#888;font-size:13px;padding-top:20px;border-top:1px solid #eee}
    </style></head><body>${doc.innerHTML}</body></html>`);
  win.document.close();
  setTimeout(()=>win.print(), 500);
  showToast('Invoice opened for printing/saving as PDF!','success');
}

/* ════════════════════════════════
   PROJECT TIMELINE
   ════════════════════════════════ */
let timelines = {
  1: [
    { id:1, title:'Project Kickoff',      date:'2025-01-15', status:'Completed', desc:'Initial meeting and requirements gathered' },
    { id:2, title:'UI/UX Design',          date:'2025-02-01', status:'Completed', desc:'Wireframes and design approved by client' },
    { id:3, title:'Frontend Development',  date:'2025-02-20', status:'Completed', desc:'All pages built and responsive' },
    { id:4, title:'Backend Development',   date:'2025-03-10', status:'In Progress', desc:'API integration in progress' },
    { id:5, title:'Testing & Delivery',    date:'2025-03-25', status:'Pending', desc:'QA and final delivery' },
  ],
  3: [
    { id:1, title:'Requirements Gathering', date:'2025-02-18', status:'Completed', desc:'Full ERP scope documented' },
    { id:2, title:'Development',            date:'2025-03-01', status:'Completed', desc:'ERP system built' },
    { id:3, title:'Client Training',        date:'2025-03-10', status:'Completed', desc:'Team trained on system usage' },
    { id:4, title:'Delivery',              date:'2025-03-15', status:'Completed', desc:'Project completed successfully' },
  ]
};
let msNextId = 10;

async function loadTimelinePage() {
  const clients = demoMode ? demoClients : (await api('GET','/clients')||[]);
  const sel = document.getElementById('timelineClientId');
  sel.innerHTML = '<option value="">-- Select a Client --</option>' +
    clients.map(c=>`<option value="${c.id}">${c.name} — ${c.company_name||''}</option>`).join('');
}

function loadTimeline() {
  const cid = parseInt(document.getElementById('timelineClientId').value);
  const container = document.getElementById('timelineContent');
  if (!cid) { container.innerHTML=''; return; }
  const milestones = timelines[cid] || [];
  const client = demoClients.find(c=>c.id===cid);
  const done = milestones.filter(m=>m.status==='Completed').length;
  const pct  = milestones.length ? Math.round((done/milestones.length)*100) : 0;

  if (!milestones.length) {
    container.innerHTML = `
      <div class="timeline-empty-state">
        <div class="timeline-empty-icon">📅</div>
        <div class="timeline-empty-title">No milestones yet</div>
        <div class="timeline-empty-sub">Click "+ Add Milestone" to start tracking this project's progress</div>
        <button class="btn-primary" style="margin-top:16px" onclick="addMilestone()">+ Add First Milestone</button>
      </div>`;
    return;
  }
  container.innerHTML = `
    <div class="timeline-header-card">
      <div class="timeline-client-name">${client?.name||'Client'} — ${client?.project_name||'Project'}</div>
      <div class="timeline-progress-wrap">
        <div class="timeline-progress-label"><span>Overall Progress</span><span>${pct}%</span></div>
        <div class="profile-progress-track" style="height:12px">
          <div class="profile-progress-fill" style="width:${pct}%;background:${pct===100?'var(--c2)':pct>50?'var(--c1)':'var(--c3)'}"></div>
        </div>
      </div>
    </div>
    <div class="timeline-list">
      ${milestones.map((m,i)=>`
        <div class="timeline-item">
          <div class="timeline-left">
            <div class="timeline-dot ${m.status==='Completed'?'dot-done':m.status==='In Progress'?'dot-active':'dot-pending'}">
              ${m.status==='Completed'?'✓':m.status==='In Progress'?'↻':'○'}
            </div>
            ${i < milestones.length-1 ? '<div class="timeline-line"></div>' : ''}
          </div>
          <div class="timeline-body">
            <div class="timeline-title">${m.title}</div>
            <div class="timeline-date">📅 ${m.date}</div>
            <div class="timeline-desc">${m.desc||''}</div>
            <span class="badge ${m.status==='Completed'?'badge-completed':m.status==='In Progress'?'badge-progress':'badge-pending'}">${m.status}</span>
          </div>
        </div>`).join('')}
    </div>`;
}

function addMilestone() {
  const cid = document.getElementById('timelineClientId').value;
  if (!cid) { showToast('Please select a client first','error'); return; }
  document.getElementById('msTitle').value='';
  document.getElementById('msDate').value=new Date().toISOString().split('T')[0];
  document.getElementById('msStatus').value='Pending';
  document.getElementById('msDesc').value='';
  document.getElementById('milestoneModal').classList.remove('hidden');
}
function closeMilestoneModal() { document.getElementById('milestoneModal').classList.add('hidden'); }

function saveMilestone() {
  const cid   = parseInt(document.getElementById('timelineClientId').value);
  const title = document.getElementById('msTitle').value.trim();
  if (!title) { showToast('Title is required','error'); return; }
  if (!timelines[cid]) timelines[cid] = [];
  timelines[cid].push({ id:msNextId++, title, date:document.getElementById('msDate').value, status:document.getElementById('msStatus').value, desc:document.getElementById('msDesc').value });
  showToast('Milestone added!','success');
  closeMilestoneModal();
  loadTimeline();
}

/* ════════════════════════════════
   RATINGS & FEEDBACK
   ════════════════════════════════ */
let ratings = [
  { id:1, clientId:3, clientName:'Ravi Kumar',   company:'Enterprise Solutions', rating:5, feedback:'Excellent work! Delivered on time and exactly what we needed.', date:'2025-03-05' },
  { id:2, clientId:5, clientName:'Sanjay Patel', company:'Digital Agency',       rating:4, feedback:'Great service and communication throughout the project.', date:'2025-03-22' },
];
let selectedRating = 0;
let ratingNextId = 3;

function loadRatings() {
  // Summary
  const avg = ratings.length ? (ratings.reduce((s,r)=>s+r.rating,0)/ratings.length).toFixed(1) : 0;
  document.getElementById('ratingsSummary').innerHTML = `
    <div class="rating-summary-card">
      <div class="rating-avg-num">${avg}</div>
      <div class="rating-avg-stars">${renderStars(parseFloat(avg))}</div>
      <div class="rating-avg-label">Average Rating</div>
      <div class="rating-avg-count">${ratings.length} review${ratings.length!==1?'s':''}</div>
    </div>
    <div class="rating-bars-card">
      ${[5,4,3,2,1].map(n=>{
        const count = ratings.filter(r=>r.rating===n).length;
        const pct   = ratings.length ? (count/ratings.length*100).toFixed(0) : 0;
        return `<div class="rating-bar-row">
          <span class="rating-bar-label">${n}★</span>
          <div class="rating-bar-track"><div class="rating-bar-fill" style="width:${pct}%;background:${n>=4?'var(--c2)':n===3?'var(--c4)':'var(--c3)'}"></div></div>
          <span class="rating-bar-count">${count}</span>
        </div>`;
      }).join('')}
    </div>`;

  // Grid
  document.getElementById('ratingsGrid').innerHTML = ratings.length
    ? ratings.map(r=>`
        <div class="rating-card">
          <div class="rating-card-header">
            <div class="rating-avatar">${r.clientName.charAt(0)}</div>
            <div>
              <div class="rating-client-name">${r.clientName}</div>
              <div class="rating-company">${r.company}</div>
            </div>
            <div class="rating-stars">${renderStars(r.rating)}</div>
          </div>
          <div class="rating-feedback">"${r.feedback}"</div>
          <div class="rating-date">📅 ${r.date}</div>
        </div>`).join('')
    : '<div class="empty-state"><div class="empty-state-icon">⭐</div><div class="empty-state-text">No ratings yet</div></div>';
}

function renderStars(n) {
  return [1,2,3,4,5].map(i=>`<span style="color:${i<=n?'#ffb347':'#444'};font-size:1.1rem">★</span>`).join('');
}

function openRatingModal() {
  selectedRating = 0;
  document.getElementById('ratingFeedback').value='';
  setRating(0);
  document.getElementById('ratingModal').classList.remove('hidden');
}
function closeRatingModal() { document.getElementById('ratingModal').classList.add('hidden'); }

function setRating(val) {
  selectedRating = val;
  document.querySelectorAll('.star-input').forEach((s,i)=>{
    s.style.color = i < val ? '#ffb347' : '#555';
  });
}

function submitRating() {
  if (!selectedRating) { showToast('Please select a rating','error'); return; }
  const clientId = parseInt(sessionStorage.getItem('nexacrm_clientId'));
  const client   = demoClients.find(c=>c.id===clientId) || { name:'Client', company_name:'' };
  ratings.push({ id:ratingNextId++, clientId, clientName:client.name, company:client.company_name||'', rating:selectedRating, feedback:document.getElementById('ratingFeedback').value||'Great service!', date:new Date().toISOString().split('T')[0] });
  showToast('Thank you for your feedback! ⭐','success');
  closeRatingModal();
}

/* ════════════════════════════════
   PUBLIC ENQUIRY FORM
   ════════════════════════════════ */
function loadEnquiryForm() {
  renderPublicEnquiries();
}

function renderPublicEnquiries() {
  const list = document.getElementById('publicEnqList');
  if (!list) return;
  if (!enquiries.length) { list.innerHTML='<div class="pempty">No enquiries received yet</div>'; return; }
  list.innerHTML = enquiries.slice().reverse().map(e=>`
    <div class="pub-enq-card">
      <div class="pub-enq-header">
        <strong>${e.name}</strong>
        <span class="badge badge-${e.status==='New'?'due':e.status==='Contacted'?'partial':e.status==='Converted'?'completed':'progress'}">${e.status}</span>
      </div>
      <div class="pub-enq-detail">📞 ${e.phone||'—'} &nbsp;|&nbsp; ✉ ${e.email||'—'}</div>
      <div class="pub-enq-detail">🔧 ${e.service||'—'}</div>
      ${e.message?`<div class="pub-enq-msg">"${e.message}"</div>`:''}
      <div class="pub-enq-date">📅 ${formatDate(e.created_at)}</div>
    </div>`).join('');
}

function submitPublicEnquiry() {
  showToast('Enquiry submitted! We will contact you soon.','success');
}

function copyEnquiryLink() {
  navigator.clipboard.writeText(window.location.href + '#enquiry-form').catch(()=>{});
  showToast('Link copied! Share with potential clients.','success');
}

/* ════════════════════════════════
   BOOT
   ════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => { checkAuth(); updateTopbarDate(); initTheme(); setInterval(updateTopbarDate,60000); });