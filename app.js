// AFYA Static - App Router & Pages

// ===== Init =====
function init() {
  // Seed default medical data on first load
  const data = DB.load();
  if (data.symptoms.length === 0) {
    seedMedicalData();
  }

  // Apply language direction
  document.body.dir = I18N.dir();
  document.documentElement.lang = I18N.current();

  // Check auth and route
  window.addEventListener('hashchange', router);
  router();
}

// ===== Router =====
function router() {
  const path = window.location.hash.slice(1) || '/';
  const user = DB.currentUser();

  // Public routes
  if (path === '/login' || path === '/') {
    if (user) {
      window.location.hash = '/home';
      return;
    }
    if (path !== '/login') {
      window.location.hash = '/login';
      return;
    }
    renderLoginPage();
    return;
  }

  // Protected routes
  if (!user) {
    window.location.hash = '/login';
    return;
  }

  // Parse path
  const segments = path.split('/').filter(Boolean);

  if (segments[0] === 'home') return renderHomePage();
  if (segments[0] === 'department' && segments[1]) return renderDepartmentPage(segments[1]);
  if (segments[0] === 'workflow') return renderWorkflowPage();
  if (segments[0] === 'disease' && segments[1]) return renderDiseasePage(segments[1]);
  if (segments[0] === 'drug' && segments[1]) return renderDrugPage(segments[1]);
  if (segments[0] === 'test' && segments[1]) return renderTestPage(segments[1]);
  if (segments[0] === 'search') return renderSearchPage();
  if (segments[0] === 'locale') {
    I18N.toggle();
    document.body.dir = I18N.dir();
    document.documentElement.lang = I18N.current();
    window.history.back();
    return;
  }

  // Admin routes
  if (segments[0] === 'admin') {
    if (user.role !== 'dev_admin') {
      renderForbiddenPage();
      return;
    }
    if (!segments[1]) return renderAdminDashboard();
    if (segments[1] === 'departments') {
      if (!segments[2]) return renderAdminDepartments();
      if (segments[2] === 'new') return renderAdminDepartmentForm();
      if (segments[2] === 'edit' && segments[3]) return renderAdminDepartmentForm(segments[3]);
    }
    if (segments[1] === 'symptoms') {
      if (!segments[2]) return renderAdminSymptoms();
      if (segments[2] === 'new') return renderAdminSymptomForm();
      if (segments[2] === 'edit' && segments[3]) return renderAdminSymptomDetail(segments[3]);
    }
    if (segments[1] === 'diseases') {
      if (!segments[2]) return renderAdminDiseases();
      if (segments[2] === 'new') return renderAdminDiseaseForm();
      if (segments[2] === 'edit' && segments[3]) return renderAdminDiseaseForm(segments[3]);
    }
    if (segments[1] === 'drugs') {
      if (!segments[2]) return renderAdminDrugs();
      if (segments[2] === 'new') return renderAdminDrugForm();
      if (segments[2] === 'edit' && segments[3]) return renderAdminDrugForm(segments[3]);
    }
    if (segments[1] === 'tests') {
      if (!segments[2]) return renderAdminTests();
      if (segments[2] === 'new') return renderAdminTestForm();
      if (segments[2] === 'edit' && segments[3]) return renderAdminTestForm(segments[3]);
    }
    if (segments[1] === 'sources') return renderAdminSources();
    if (segments[1] === 'audit') return renderAdminAudit();
  }

  // 404
  renderNotFoundPage();
}

// ===== Render helpers =====
function render(html) {
  document.getElementById('app').innerHTML = html;
  document.body.dir = I18N.dir();
  document.documentElement.lang = I18N.current();
}

function navBar(activePage = '') {
  const user = DB.currentUser();
  const adminLink = user && user.role === 'dev_admin'
    ? `<a href="#/admin" class="${activePage === 'admin' ? 'active' : ''}">${I18N.t('nav.admin')}</a>`
    : '';
  return `
    <nav class="topnav">
      <div class="topnav-brand">
        <span class="brand-mark">ع</span>
        <div>
          <div class="brand-name">${I18N.t('app.name')}</div>
          <div class="brand-sub">${I18N.t('app.tagline')}</div>
        </div>
      </div>
      <div class="topnav-links">
        <a href="#/home" class="${activePage === 'home' ? 'active' : ''}">${I18N.t('nav.home')}</a>
        <a href="#/workflow" class="${activePage === 'workflow' ? 'active' : ''}">${I18N.t('nav.workflow')}</a>
        <a href="#/search" class="${activePage === 'search' ? 'active' : ''}">🔍 ${I18N.t('nav.search')}</a>
        ${adminLink}
      </div>
      <div class="topnav-user">
        <a href="#/locale" class="lang-toggle">${I18N.current() === 'ar' ? 'EN' : 'ع'}</a>
        <div class="user-pill">
          <div class="user-avatar">${(user.name || '?').charAt(0)}</div>
          <div class="user-meta">
            <div class="user-name">${escapeHtml(user.name || '')}</div>
          </div>
        </div>
        <button onclick="logout()" class="btn-logout">${I18N.t('nav.logout')}</button>
      </div>
    </nav>
  `;
}

function adminNavBar(active) {
  const user = DB.currentUser();
  const items = [
    ['dashboard', 'admin.dashboard', '#/admin'],
    ['departments', 'admin.departments', '#/admin/departments'],
    ['symptoms', 'admin.symptoms', '#/admin/symptoms'],
    ['diseases', 'admin.diseases', '#/admin/diseases'],
    ['drugs', 'admin.drugs', '#/admin/drugs'],
    ['tests', 'admin.tests', '#/admin/tests'],
    ['sources', 'admin.sources', '#/admin/sources'],
    ['audit', 'admin.audit', '#/admin/audit']
  ];
  const links = items.map(([key, tr, href]) =>
    `<a href="${href}" class="${active === key ? 'active' : ''}">${I18N.t(tr)}</a>`
  ).join('');
  return `
    <nav class="topnav admin-nav">
      <div class="topnav-brand">
        <span class="brand-mark" style="background:linear-gradient(135deg,#f59e0b,#dc2626)">ع</span>
        <div><div class="brand-name">Admin</div></div>
      </div>
      <div class="topnav-links">${links}</div>
      <div class="topnav-user">
        <a href="#/home" class="btn-logout">← ${I18N.t('nav.home')}</a>
        <button onclick="logout()" class="btn-logout">${I18N.t('nav.logout')}</button>
      </div>
    </nav>
  `;
}

// ===== Pages =====

function renderLoginPage() {
  const error = new URLSearchParams(window.location.hash).get('error');
  const html = `
    <div class="auth-wrap">
      <div class="auth-card">
        <div class="auth-brand">
          <div class="brand-mark-lg">ع</div>
          <h1>${I18N.t('app.name')}</h1>
          <p class="brand-tagline">${I18N.t('app.tagline')}</p>
        </div>
        ${error ? `<div class="alert alert-error">${I18N.t('auth.error')}</div>` : ''}
        <form class="auth-form" onsubmit="return doLogin(event)">
          <div class="form-group">
            <label>${I18N.t('auth.email')}</label>
            <input type="email" name="email" required value="admin@afya.local" placeholder="doctor@hospital.sd">
          </div>
          <div class="form-group">
            <label>${I18N.t('auth.password')}</label>
            <input type="password" name="password" required value="admin123">
          </div>
          <button type="submit" class="btn btn-primary btn-block">${I18N.t('auth.login_btn')}</button>
        </form>
        <div class="alert alert-warn" style="margin-top:16px;font-size:11px">
          🔑 الحساب التجريبي: <code>admin@afya.local</code> / <code>admin123</code>
        </div>
      </div>
    </div>
  `;
  render(html);
}

function doLogin(e) {
  e.preventDefault();
  const form = e.target;
  const email = form.email.value;
  const password = form.password.value;
  const user = DB.login(email, password);
  if (user) {
    window.location.hash = '/home';
  } else {
    alert(I18N.t('auth.error'));
  }
  return false;
}

function logout() {
  DB.logout();
  window.location.hash = '/login';
}

function renderHomePage() {
  const user = DB.currentUser();
  const departments = DB.listDepartments(true);
  const stats = DB.stats();

  const deptCards = departments.length === 0
    ? `<div class="empty-state-large"><div class="empty-icon">🏥</div><p>لا توجد أقسام مفعّلة</p></div>`
    : departments.map(d => `
      <a href="#/department/${d.id}" class="dept-card">
        <div class="dept-icon">${d.icon || '🏥'}</div>
        <div class="dept-name">${escapeHtml(d.name)}</div>
        ${d.nameAr ? `<div class="dept-name-ar">${escapeHtml(d.nameAr)}</div>` : ''}
        ${d.description ? `<div class="dept-desc">${escapeHtml(d.description)}</div>` : ''}
      </a>
    `).join('');

  const html = `
    ${navBar('home')}
    <main class="container">
      <div class="page-head">
        <div>
          <h1>${I18N.t('home.title')}</h1>
          <p>${I18N.t('home.subtitle')}</p>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-card stat-blue"><div class="stat-icon">🏥</div><div class="stat-value">${stats.departments}</div><div class="stat-label">${I18N.t('home.stats.depts')}</div></div>
        <div class="stat-card stat-green"><div class="stat-icon">📋</div><div class="stat-value">${stats.diseases}</div><div class="stat-label">${I18N.t('home.stats.diseases')}</div></div>
        <div class="stat-card stat-orange"><div class="stat-icon">🩺</div><div class="stat-value">${stats.symptoms}</div><div class="stat-label">${I18N.t('home.stats.symptoms')}</div></div>
        <div class="stat-card stat-purple"><div class="stat-icon">💊</div><div class="stat-value">${stats.drugs}</div><div class="stat-label">${I18N.t('home.stats.drugs')}</div></div>
      </div>
      <div class="departments-grid">${deptCards}</div>
    </main>
    <footer class="footer">${I18N.t('app.name')} · Static Demo v1</footer>
  `;
  render(html);
}

function renderDepartmentPage(deptId) {
  const dept = DB.getDepartment(deptId);
  if (!dept) return renderNotFoundPage();

  const symptoms = DB.symptomsForDepartment(deptId);
  const diseases = DB.diseasesForDepartment(deptId);

  const symHtml = symptoms.length === 0
    ? `<div class="empty-state"><p>${I18N.t('wf.no_symptoms')}</p></div>`
    : `<div class="symptoms-list">${symptoms.map(s =>
        `<a href="#/workflow?dept=${deptId}&symptom=${s.id}" class="symptom-pill">${escapeHtml(s.name)}</a>`
      ).join('')}</div>`;

  const disHtml = diseases.length === 0
    ? `<div class="empty-state"><p>لا توجد أمراض مسجلة</p></div>`
    : `<div class="cards-grid">${diseases.map(d => `
        <a href="#/disease/${d.id}" class="disease-card">
          <div class="disease-name-ar">${escapeHtml(d.name)}</div>
          ${d.scientificName ? `<div class="disease-name-en">${escapeHtml(d.scientificName)}</div>` : ''}
        </a>
      `).join('')}</div>`;

  const html = `
    ${navBar('')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/home" class="back-link">← ${I18N.t('home.title')}</a>
          <h1>${dept.icon || '🏥'} ${escapeHtml(dept.name)}</h1>
          <p>${escapeHtml(dept.nameAr || '')} ${dept.description ? '· ' + escapeHtml(dept.description) : ''}</p>
        </div>
        <a href="#/workflow?dept=${deptId}" class="btn btn-primary">🩺 ${I18N.t('nav.workflow')}</a>
      </div>
      <div class="dashboard-grid">
        <div class="card">
          <div class="card-head"><h2>${I18N.t('wf.select_symptom')}</h2></div>
          <div class="card-body">${symHtml}</div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${I18N.t('admin.diseases')}</h2></div>
          <div class="card-body">${disHtml}</div>
        </div>
      </div>
    </main>
  `;
  render(html);
}

function renderWorkflowPage() {
  const hash = window.location.hash;
  const queryStr = hash.split('?')[1] || '';
  const params = new URLSearchParams(queryStr);
  const deptId = params.get('dept') || '';
  const symptomId = params.get('symptom') || '';

  const departments = DB.listDepartments(true);
  const symptoms = deptId ? DB.symptomsForDepartment(deptId) : [];
  const symptom = symptomId ? DB.getSymptom(symptomId) : null;

  let step3Html = '';
  if (symptom) {
    const redFlagsHtml = (symptom.redFlags || []).length
      ? `<div class="alert alert-error"><strong>⚠️ ${I18N.t('wf.red_flags')}:</strong><ul>${symptom.redFlags.map(rf => `<li>${escapeHtml(rf.text)}</li>`).join('')}</ul></div>`
      : '';

    const questionsHtml = (symptom.questions || []).map(q => `
      <div class="question-block">
        <h3>${escapeHtml(q.text)}</h3>
        <div class="options-grid">
          ${(q.options || []).map(o => `
            <label class="option-pill">
              <input type="checkbox" name="symptom_${symptom.id}" value="${escapeHtml(o.value)}">
              <span>${escapeHtml(o.text)}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');

    step3Html = `
      <div class="card workflow-step">
        <div class="card-head"><h2>${I18N.t('wf.step3')}: ${escapeHtml(symptom.name)}</h2></div>
        <div class="card-body">
          ${redFlagsHtml}
          <form onsubmit="return submitWorkflow(event, '${deptId}', '${symptomId}')">
            ${questionsHtml}
            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-block">${I18N.t('wf.view_results')} →</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  const html = `
    ${navBar('workflow')}
    <main class="container">
      <div class="page-head">
        <h1>${I18N.t('wf.step1')} → ${I18N.t('wf.step2')} ${symptom ? '→ ' + I18N.t('wf.step3') : ''}</h1>
      </div>
      <div class="workflow-grid">
        <div class="card workflow-step ${deptId ? 'step-done' : ''}">
          <div class="card-head"><h2>${I18N.t('wf.step1')}</h2></div>
          <div class="card-body">
            <div class="dept-pills">
              ${departments.map(d => `
                <a href="#/workflow?${symptomId ? 'symptom=' + symptomId + '&' : ''}dept=${d.id}" class="dept-pill ${deptId === d.id ? 'selected' : ''}">
                  ${d.icon || '🏥'} ${escapeHtml(d.name)}
                </a>
              `).join('')}
            </div>
          </div>
        </div>
        ${deptId ? `
          <div class="card workflow-step ${symptomId ? 'step-done' : ''}">
            <div class="card-head"><h2>${I18N.t('wf.step2')}</h2></div>
            <div class="card-body">
              ${symptoms.length === 0
                ? `<p class="empty-inline">${I18N.t('wf.no_symptoms')}</p>`
                : `<div class="symptoms-list">${symptoms.map(s =>
                    `<a href="#/workflow?dept=${deptId}&symptom=${s.id}" class="symptom-pill ${symptomId === s.id ? 'selected' : ''}">${escapeHtml(s.name)}</a>`
                  ).join('')}</div>`
              }
            </div>
          </div>
        ` : ''}
        ${step3Html}
      </div>
    </main>
  `;
  render(html);
}

function submitWorkflow(e, deptId, primarySymptomId) {
  e.preventDefault();
  // Collect all checked symptoms (primary + from questions, but for simplicity treat each as a separate symptom)
  const selectedSymptomIds = [primarySymptomId];
  // (In a real system, the question answers would refine the score. For demo, we use the primary symptom.)

  // Save to sessionStorage and navigate to results
  sessionStorage.setItem('workflow_results', JSON.stringify({ deptId, selectedSymptomIds }));
  window.location.hash = '/workflow/results';
  return false;
}

function renderWorkflowResultsPage() {
  const raw = sessionStorage.getItem('workflow_results');
  if (!raw) {
    window.location.hash = '/workflow';
    return;
  }
  const { deptId, selectedSymptomIds } = JSON.parse(raw);
  const suggestions = DB.suggestDiseases(selectedSymptomIds);

  const html = `
    ${navBar('')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/workflow" class="back-link">← ${I18N.t('nav.workflow')}</a>
          <h1>${I18N.t('wf.step4')}</h1>
        </div>
      </div>
      ${suggestions.length === 0
        ? `<div class="empty-state-large"><div class="empty-icon">🔍</div><h3>${I18N.t('wf.no_results')}</h3></div>`
        : `<div class="suggestions-list">${suggestions.map((s, i) => `
            <div class="card suggestion-card">
              <div class="card-head">
                <h2>
                  <span class="rank-badge">#${i + 1}</span>
                  <a href="#/disease/${s.disease.id}" style="color:inherit;text-decoration:none">${escapeHtml(s.disease.name)}</a>
                </h2>
                <div class="score-bar">
                  <div class="score-fill" style="width:${s.score}%"></div>
                  <span class="score-text">${I18N.t('wf.match_score')}: ${s.score}%</span>
                </div>
              </div>
              <div class="card-body">
                <div class="suggestion-grid">
                  ${s.matchedSymptoms.length ? `
                    <div class="sug-section sug-evidence">
                      <h4>✅ ${I18N.t('wf.evidence')}</h4>
                      <ul>${s.matchedSymptoms.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
                    </div>
                  ` : ''}
                  ${s.missingSymptoms.length ? `
                    <div class="sug-section sug-missing">
                      <h4>❓ ${I18N.t('wf.missing')}</h4>
                      <ul>${s.missingSymptoms.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
                    </div>
                  ` : ''}
                  ${s.redFlags.length ? `
                    <div class="sug-section sug-danger">
                      <h4>🚨 ${I18N.t('wf.red_flags')}</h4>
                      <ul>${s.redFlags.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
                    </div>
                  ` : ''}
                  ${s.recommendedTests.length ? `
                    <div class="sug-section sug-tests">
                      <h4>🧪 ${I18N.t('wf.recommended_tests')}</h4>
                      <ul>${s.recommendedTests.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
                    </div>
                  ` : ''}
                </div>
                <div class="suggestion-actions">
                  <a href="#/disease/${s.disease.id}" class="btn btn-primary btn-sm">${I18N.t('wf.view_disease')}</a>
                </div>
              </div>
            </div>
          `).join('')}</div>`
      }
    </main>
  `;
  render(html);
}

// Add results route to router
const originalRouter = router;
router = function() {
  const path = window.location.hash.slice(1) || '/';
  if (path.startsWith('/workflow/results')) {
    const user = DB.currentUser();
    if (!user) { window.location.hash = '/login'; return; }
    renderWorkflowResultsPage();
    return;
  }
  originalRouter();
};

function renderDiseasePage(id) {
  const disease = DB.getDisease(id);
  if (!disease) return renderNotFoundPage();

  const section = (icon, title, content) => content ? `
    <div class="card">
      <div class="card-head"><h2>${icon} ${title}</h2></div>
      <div class="card-body">${content}</div>
    </div>
  ` : '';

  const list = (items) => items && items.length ? `<ul>${items.map(i => `<li>${escapeHtml(typeof i === 'string' ? i : i.text || i.name || JSON.stringify(i))}</li>`).join('')}</ul>` : '';

  const redFlagsList = (disease.redFlags || []).length ? `<ul>${disease.redFlags.map(rf => `<li>${escapeHtml(rf.text)}</li>`).join('')}</ul>` : '';
  const differentialsList = (disease.differentials || []).length ? `<ul>${disease.differentials.map(d => `<li><strong>${escapeHtml(d.name)}</strong>${d.feature ? ': ' + escapeHtml(d.feature) : ''}</li>`).join('')}</ul>` : '';
  const testsList = (disease.tests || []).length ? `<ul>${disease.tests.map(t => `<li>[${escapeHtml(t.type)}] ${escapeHtml(t.name)}</li>`).join('')}</ul>` : '';
  const drugsList = (disease.drugs || []).length ? `<ul>${disease.drugs.map(d => `<li>[${escapeHtml(d.type)}] ${escapeHtml(d.name)}${d.dosage ? ' - ' + escapeHtml(d.dosage) : ''}${d.duration ? ' - ' + escapeHtml(d.duration) : ''}</li>`).join('')}</ul>` : '';

  const protocolHtml = disease.protocol ? `
    <div class="card protocol-card">
      <div class="card-head"><h2>📋 ${I18N.t('disease.protocol')} v${escapeHtml(disease.protocol.version || '1.0')}</h2></div>
      <div class="card-body">
        <div style="white-space:pre-wrap">${escapeHtml(disease.protocol.steps || '')}</div>
        ${disease.protocol.warnings ? `<div class="alert alert-warn" style="margin-top:10px">⚠️ ${escapeHtml(disease.protocol.warnings)}</div>` : ''}
      </div>
    </div>
  ` : '';

  const html = `
    ${navBar('')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/home" class="back-link">← ${I18N.t('home.title')}</a>
          <h1>${escapeHtml(disease.name)}</h1>
          <p>
            ${disease.scientificName ? escapeHtml(disease.scientificName) : ''}
            ${disease.icdCode ? ' · <code>ICD ' + escapeHtml(disease.icdCode) + '</code>' : ''}
            ${disease.confidenceLevel ? ' · ثقة: ' + escapeHtml(disease.confidenceLevel) : ''}
          </p>
        </div>
      </div>
      <div class="disease-detail-grid">
        ${section('📖', I18N.t('disease.definition'), disease.definition ? `<p>${escapeHtml(disease.definition)}</p>` : '')}
        ${section('⚠️', I18N.t('disease.risk_factors'), disease.riskFactors ? `<p>${escapeHtml(disease.riskFactors)}</p>` : '')}
        ${section('🚨', I18N.t('disease.red_flags'), redFlagsList)}
        ${section('📋', I18N.t('disease.history_questions'), list(disease.historyQuestions))}
        ${section('🩺', I18N.t('disease.examination'), list(disease.examinations))}
        ${section('🔀', I18N.t('disease.differentials'), differentialsList)}
        ${section('🧪', I18N.t('disease.tests'), testsList)}
        ${section('💊', I18N.t('disease.treatment'), drugsList)}
        ${section('⚠️', I18N.t('disease.complications'), list((disease.complications || []).map(c => c.text)))}
        ${protocolHtml}
      </div>
    </main>
  `;
  render(html);
}

function renderDrugPage(id) {
  const drug = DB.getDrug(id);
  if (!drug) return renderNotFoundPage();

  const row = (label, value) => value ? `<div class="info-row"><span class="info-label">${label}</span><span class="info-value">${escapeHtml(value)}</span></div>` : '';

  const html = `
    ${navBar('')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/home" class="back-link">← ${I18N.t('home.title')}</a>
          <h1>💊 ${escapeHtml(drug.genericName)}</h1>
          ${drug.brandNames ? `<p>${escapeHtml(drug.brandNames)}</p>` : ''}
        </div>
      </div>
      <div class="detail-grid">
        ${drug.dosage ? `<div class="card"><div class="card-head"><h2>الجرعة</h2></div><div class="card-body"><p>${escapeHtml(drug.dosage)} · ${escapeHtml(drug.route || '')} · ${escapeHtml(drug.frequency || '')}</p></div></div>` : ''}
        ${drug.indication ? `<div class="card"><div class="card-head"><h2>الاستطباب</h2></div><div class="card-body"><p>${escapeHtml(drug.indication)}</p></div></div>` : ''}
        ${drug.contraindications ? `<div class="card alert-card"><div class="card-head"><h2>🚫 موانع الاستعمال</h2></div><div class="card-body"><p>${escapeHtml(drug.contraindications)}</p></div></div>` : ''}
        ${drug.warnings ? `<div class="card alert-card"><div class="card-head"><h2>⚠️ تحذيرات</h2></div><div class="card-body"><p>${escapeHtml(drug.warnings)}</p></div></div>` : ''}
        ${drug.sideEffects ? `<div class="card"><div class="card-head"><h2>الآثار الجانبية</h2></div><div class="card-body"><p>${escapeHtml(drug.sideEffects)}</p></div></div>` : ''}
        ${drug.interactions ? `<div class="card"><div class="card-head"><h2>التداخلات</h2></div><div class="card-body"><p>${escapeHtml(drug.interactions)}</p></div></div>` : ''}
        <div class="card" style="border-right-color:#8b5cf6">
          <div class="card-head"><h2>🛡️ السلامة</h2></div>
          <div class="card-body">
            ${row('الأطفال', drug.pediatricUse)}
            ${row('الحمل', drug.pregnancy)}
            ${row('الكلوى', drug.renal)}
            ${row('الكبد', drug.hepatic)}
          </div>
        </div>
      </div>
    </main>
  `;
  render(html);
}

function renderTestPage(id) {
  const test = DB.getTest(id);
  if (!test) return renderNotFoundPage();

  const section = (icon, title, content) => content ? `
    <div class="card">
      <div class="card-head"><h2>${icon} ${title}</h2></div>
      <div class="card-body"><p>${escapeHtml(content)}</p></div>
    </div>
  ` : '';

  const html = `
    ${navBar('')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/home" class="back-link">← ${I18N.t('home.title')}</a>
          <h1>🧪 ${escapeHtml(test.name)}</h1>
          ${test.shortName ? `<p>${escapeHtml(test.shortName)}</p>` : ''}
        </div>
      </div>
      <div class="detail-grid">
        ${section('📋', 'الغرض', test.purpose)}
        ${test.normalRange ? `<div class="card" style="border-right-color:var(--c-success)"><div class="card-head"><h2>المدى الطبيعي</h2></div><div class="card-body"><p>${escapeHtml(test.normalRange)}</p></div></div>` : ''}
        ${test.criticalValues ? `<div class="card alert-card"><div class="card-head"><h2>🚨 القيم الحرجة</h2></div><div class="card-body"><p>${escapeHtml(test.criticalValues)}</p></div></div>` : ''}
        ${section('🔍', 'النتائج غير الطبيعية', test.abnormalFindings)}
        ${section('📅', 'متى يُطلب', test.whenToRequest)}
        ${section('🔁', 'متى يُعاد', test.whenToRepeat)}
      </div>
    </main>
  `;
  render(html);
}

function renderSearchPage() {
  const query = new URLSearchParams(window.location.hash.split('?')[1] || '').get('q') || '';
  const results = query ? DB.search(query) : { diseases: [], drugs: [], tests: [] };

  const html = `
    ${navBar('search')}
    <main class="container">
      <div class="page-head"><h1>🔍 ${I18N.t('nav.search')}</h1></div>
      <form class="search-bar" onsubmit="return doSearch(event)">
        <input type="text" name="q" value="${escapeHtml(query)}" placeholder="${I18N.t('common.search_placeholder')}" autofocus>
        <button type="submit" class="btn btn-primary">${I18N.t('nav.search')}</button>
      </form>
      ${query ? `
        <h2 style="margin:14px 0 8px">الأمراض (${results.diseases.length})</h2>
        <div class="cards-grid">${results.diseases.map(d => `
          <a href="#/disease/${d.id}" class="disease-card">
            <div class="disease-name-ar">${escapeHtml(d.name)}</div>
            <div class="disease-name-en">${escapeHtml(d.scientificName || '')}</div>
          </a>
        `).join('') || '<p class="empty-inline">' + I18N.t('common.no_results') + '</p>'}</div>

        <h2 style="margin:14px 0 8px">الأدوية (${results.drugs.length})</h2>
        <div class="cards-grid">${results.drugs.map(d => `
          <a href="#/drug/${d.id}" class="disease-card">
            <div class="disease-name-ar">💊 ${escapeHtml(d.genericName)}</div>
            <div class="disease-name-en">${escapeHtml(d.brandNames || '')}</div>
          </a>
        `).join('') || '<p class="empty-inline">' + I18N.t('common.no_results') + '</p>'}</div>

        <h2 style="margin:14px 0 8px">الفحوصات (${results.tests.length})</h2>
        <div class="cards-grid">${results.tests.map(t => `
          <a href="#/test/${t.id}" class="disease-card">
            <div class="disease-name-ar">🧪 ${escapeHtml(t.name)}</div>
            <div class="disease-name-en">${escapeHtml(t.shortName || '')}</div>
          </a>
        `).join('') || '<p class="empty-inline">' + I18N.t('common.no_results') + '</p>'}</div>
      ` : ''}
    </main>
  `;
  render(html);
}

function doSearch(e) {
  e.preventDefault();
  const q = e.target.q.value;
  window.location.hash = '/search?q=' + encodeURIComponent(q);
  return false;
}

// ===== Admin Pages =====

function renderAdminDashboard() {
  const stats = DB.stats();
  const recentAudit = DB.listAuditLogs(10);

  const auditHtml = recentAudit.length === 0
    ? '<p class="empty-inline">لا توجد عمليات مسجلة</p>'
    : `<div class="table-wrap"><table class="table">
        <thead><tr><th>التاريخ</th><th>المستخدم</th><th>الإجراء</th><th>النوع</th><th>الاسم</th></tr></thead>
        <tbody>${recentAudit.map(l => `
          <tr>
            <td>${new Date(l.createdAt).toLocaleString('ar')}</td>
            <td>${escapeHtml(l.userName || '—')}</td>
            <td><span class="badge badge-${l.action}">${l.action}</span></td>
            <td>${escapeHtml(l.entityType)}</td>
            <td>${escapeHtml(l.entityName || '—')}</td>
          </tr>
        `).join('')}</tbody>
      </table></div>`;

  const html = `
    ${adminNavBar('dashboard')}
    <main class="container">
      <div class="page-head"><div><h1>${I18N.t('admin.dashboard')}</h1><p>إدارة المحتوى الطبي</p></div></div>
      <div class="stats-grid">
        <div class="stat-card stat-blue"><div class="stat-icon">🏥</div><div class="stat-value">${stats.departments}</div><div class="stat-label">${I18N.t('admin.departments')}</div><a href="#/admin/departments" class="stat-link">إدارة ←</a></div>
        <div class="stat-card stat-green"><div class="stat-icon">📋</div><div class="stat-value">${stats.diseases}</div><div class="stat-label">${I18N.t('admin.diseases')}</div><a href="#/admin/diseases" class="stat-link">إدارة ←</a></div>
        <div class="stat-card stat-orange"><div class="stat-icon">🩺</div><div class="stat-value">${stats.symptoms}</div><div class="stat-label">${I18N.t('admin.symptoms')}</div><a href="#/admin/symptoms" class="stat-link">إدارة ←</a></div>
        <div class="stat-card stat-purple"><div class="stat-icon">💊</div><div class="stat-value">${stats.drugs}</div><div class="stat-label">${I18N.t('admin.drugs')}</div><a href="#/admin/drugs" class="stat-link">إدارة ←</a></div>
      </div>
      <div class="card">
        <div class="card-head"><h2>آخر العمليات</h2><a href="#/admin/audit" class="btn btn-sm btn-secondary">عرض الكل</a></div>
        <div class="card-body">${auditHtml}</div>
      </div>
    </main>
  `;
  render(html);
}

function renderAdminDepartments() {
  const departments = DB.listDepartments(false);
  const html = `
    ${adminNavBar('departments')}
    <main class="container">
      <div class="page-head">
        <div><h1>${I18N.t('admin.departments')}</h1></div>
        <a href="#/admin/departments/new" class="btn btn-success">+ ${I18N.t('admin.add_new')}</a>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Icon</th><th>${I18N.t('admin.name')}</th><th>${I18N.t('admin.status')}</th><th>${I18N.t('admin.actions')}</th></tr></thead>
          <tbody>${departments.map(d => `
            <tr>
              <td style="font-size:24px">${d.icon || '🏥'}</td>
              <td><strong>${escapeHtml(d.name)}</strong><br><small style="color:var(--c-text-muted)">${escapeHtml(d.nameAr || '')}</small></td>
              <td>${d.isActive ? '<span class="badge badge-published">مفعّل</span>' : '<span class="badge badge-draft">معطّل</span>'}</td>
              <td>
                <a href="#/admin/departments/edit/${d.id}" class="btn btn-sm btn-primary">${I18N.t('admin.edit')}</a>
                <button onclick="deleteDept('${d.id}')" class="btn btn-sm btn-danger">${I18N.t('admin.delete')}</button>
              </td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>
  `;
  render(html);
}

function deleteDept(id) {
  if (!confirm(I18N.t('admin.confirm_delete'))) return;
  DB.deleteDepartment(id);
  router();
}

function renderAdminDepartmentForm(id) {
  const dept = id ? DB.getDepartment(id) : null;
  const html = `
    ${adminNavBar('departments')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/admin/departments" class="back-link">← ${I18N.t('admin.departments')}</a>
          <h1>${dept ? I18N.t('admin.edit') : I18N.t('admin.add_new')}</h1>
        </div>
      </div>
      <form class="form-card" onsubmit="return saveDept(event, '${id || ''}')">
        <div class="form-grid">
          <div class="form-group">
            <label>الاسم (English) *</label>
            <input type="text" name="name" required value="${dept ? escapeHtml(dept.name) : ''}">
          </div>
          <div class="form-group">
            <label>الاسم بالعربية</label>
            <input type="text" name="nameAr" value="${dept ? escapeHtml(dept.nameAr || '') : ''}">
          </div>
          <div class="form-group">
            <label>الأيقونة (إيموجي)</label>
            <input type="text" name="icon" maxlength="4" value="${dept ? escapeHtml(dept.icon || '🏥') : '🏥'}">
          </div>
          <div class="form-group">
            <label>ترتيب العرض</label>
            <input type="number" name="sortOrder" value="${dept ? dept.sortOrder : 0}">
          </div>
        </div>
        <div class="form-group">
          <label>الوصف</label>
          <textarea name="description" rows="3">${dept ? escapeHtml(dept.description || '') : ''}</textarea>
        </div>
        <div class="form-group">
          <label><input type="checkbox" name="isActive" ${!dept || dept.isActive ? 'checked' : ''}> مفعّل</label>
        </div>
        <div class="form-actions">
          <a href="#/admin/departments" class="btn btn-secondary">${I18N.t('admin.cancel')}</a>
          <button type="submit" class="btn btn-primary">${I18N.t('admin.save')}</button>
        </div>
      </form>
    </main>
  `;
  render(html);
}

function saveDept(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    name: f.name.value,
    nameAr: f.nameAr.value || null,
    icon: f.icon.value || '🏥',
    sortOrder: parseInt(f.sortOrder.value) || 0,
    description: f.description.value || null,
    isActive: f.isActive.checked
  };
  if (id) {
    DB.updateDepartment(id, data);
  } else {
    DB.createDepartment(data);
  }
  window.location.hash = '/admin/departments';
  return false;
}

function renderAdminSymptoms() {
  const symptoms = DB.listSymptoms(false);
  const html = `
    ${adminNavBar('symptoms')}
    <main class="container">
      <div class="page-head">
        <div><h1>${I18N.t('admin.symptoms')}</h1></div>
        <a href="#/admin/symptoms/new" class="btn btn-success">+ ${I18N.t('admin.add_new')}</a>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>${I18N.t('admin.name')}</th><th>${I18N.t('admin.status')}</th><th>${I18N.t('admin.actions')}</th></tr></thead>
          <tbody>${symptoms.map(s => `
            <tr>
              <td><a href="#/admin/symptoms/edit/${s.id}"><strong>${escapeHtml(s.name)}</strong></a></td>
              <td><span class="badge badge-${s.contentStatus}">${s.contentStatus}</span> ${s.isActive ? '✅' : '⛔'}</td>
              <td>
                <a href="#/admin/symptoms/edit/${s.id}" class="btn btn-sm btn-primary">${I18N.t('admin.edit')}</a>
                <button onclick="deleteSym('${s.id}')" class="btn btn-sm btn-danger">${I18N.t('admin.delete')}</button>
              </td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>
  `;
  render(html);
}

function deleteSym(id) {
  if (!confirm(I18N.t('admin.confirm_delete'))) return;
  DB.deleteSymptom(id);
  router();
}

function renderAdminSymptomForm() {
  const departments = DB.listDepartments(false);
  const html = `
    ${adminNavBar('symptoms')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/admin/symptoms" class="back-link">← ${I18N.t('admin.symptoms')}</a>
          <h1>${I18N.t('admin.add_new')}</h1>
        </div>
      </div>
      <form class="form-card" onsubmit="return saveSym(event)">
        <div class="form-group">
          <label>الاسم (English) *</label>
          <input type="text" name="name" required>
        </div>
        <div class="form-group">
          <label>الوصف</label>
          <textarea name="description" rows="3"></textarea>
        </div>
        <div class="form-group">
          <label>الأقسام المرتبطة</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${departments.map(d => `
              <label><input type="checkbox" name="deptIds" value="${d.id}"> ${d.icon || '🏥'} ${escapeHtml(d.name)}</label>
            `).join('')}
          </div>
        </div>
        <div class="form-actions">
          <a href="#/admin/symptoms" class="btn btn-secondary">${I18N.t('admin.cancel')}</a>
          <button type="submit" class="btn btn-primary">${I18N.t('admin.save')}</button>
        </div>
      </form>
    </main>
  `;
  render(html);
}

function saveSym(e) {
  e.preventDefault();
  const f = e.target;
  const deptIds = Array.from(f.querySelectorAll('input[name="deptIds"]:checked')).map(c => c.value);
  DB.createSymptom({
    name: f.name.value,
    description: f.description.value || null,
    departments: deptIds,
    questions: [],
    redFlags: []
  });
  window.location.hash = '/admin/symptoms';
  return false;
}

function renderAdminSymptomDetail(id) {
  const sym = DB.getSymptom(id);
  if (!sym) return renderNotFoundPage();

  const questionsHtml = (sym.questions || []).map(q => `
    <div class="card">
      <div class="card-head"><h2>${escapeHtml(q.text)}</h2></div>
      <div class="card-body">
        <ul>${(q.options || []).map(o => `<li>${escapeHtml(o.text)}</li>`).join('')}</ul>
      </div>
    </div>
  `).join('');

  const html = `
    ${adminNavBar('symptoms')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/admin/symptoms" class="back-link">← ${I18N.t('admin.symptoms')}</a>
          <h1>${escapeHtml(sym.name)}</h1>
          <p><span class="badge badge-${sym.contentStatus}">${sym.contentStatus}</span></p>
        </div>
      </div>
      <div class="card"><div class="card-head"><h2>المعلومات</h2></div><div class="card-body"><p>${escapeHtml(sym.description || '')}</p></div></div>
      <h2>الأسئلة المنظمة (${(sym.questions || []).length})</h2>
      ${questionsHtml || '<p class="empty-inline">لا توجد أسئلة</p>'}
    </main>
  `;
  render(html);
}

function renderAdminDiseases() {
  const diseases = DB.listDiseases(false);
  const html = `
    ${adminNavBar('diseases')}
    <main class="container">
      <div class="page-head">
        <div><h1>${I18N.t('admin.diseases')}</h1></div>
        <a href="#/admin/diseases/new" class="btn btn-success">+ ${I18N.t('admin.add_new')}</a>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>${I18N.t('admin.name')}</th><th>Scientific</th><th>ICD</th><th>${I18N.t('admin.status')}</th><th>${I18N.t('admin.actions')}</th></tr></thead>
          <tbody>${diseases.map(d => `
            <tr>
              <td><a href="#/admin/diseases/edit/${d.id}"><strong>${escapeHtml(d.name)}</strong></a></td>
              <td>${escapeHtml(d.scientificName || '—')}</td>
              <td><code>${escapeHtml(d.icdCode || '—')}</code></td>
              <td><span class="badge badge-${d.contentStatus}">${d.contentStatus}</span> ${d.isActive ? '✅' : '⛔'}</td>
              <td>
                <a href="#/admin/diseases/edit/${d.id}" class="btn btn-sm btn-primary">${I18N.t('admin.edit')}</a>
                <button onclick="deleteDis('${d.id}')" class="btn btn-sm btn-danger">${I18N.t('admin.delete')}</button>
              </td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>
  `;
  render(html);
}

function deleteDis(id) {
  if (!confirm(I18N.t('admin.confirm_delete'))) return;
  DB.deleteDisease(id);
  router();
}

function renderAdminDiseaseForm(id) {
  const disease = id ? DB.getDisease(id) : null;
  const departments = DB.listDepartments(false);
  const sources = DB.listSources();

  const html = `
    ${adminNavBar('diseases')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/admin/diseases" class="back-link">← ${I18N.t('admin.diseases')}</a>
          <h1>${disease ? I18N.t('admin.edit') : I18N.t('admin.add_new')}</h1>
        </div>
      </div>
      <form class="form-card" onsubmit="return saveDis(event, '${id || ''}')">
        <div class="form-grid">
          <div class="form-group">
            <label>الاسم *</label>
            <input type="text" name="name" required value="${disease ? escapeHtml(disease.name) : ''}">
          </div>
          <div class="form-group">
            <label>الاسم العلمي</label>
            <input type="text" name="scientificName" value="${disease ? escapeHtml(disease.scientificName || '') : ''}">
          </div>
          <div class="form-group">
            <label>القسم</label>
            <select name="departmentId">
              <option value="">—</option>
              ${departments.map(d => `<option value="${d.id}" ${disease && disease.departmentId === d.id ? 'selected' : ''}>${d.icon || '🏥'} ${escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>ICD Code</label>
            <input type="text" name="icdCode" value="${disease ? escapeHtml(disease.icdCode || '') : ''}">
          </div>
          <div class="form-group">
            <label>المصدر</label>
            <select name="sourceId">
              <option value="">—</option>
              ${sources.map(s => `<option value="${s.id}" ${disease && disease.sourceId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>مستوى الثقة</label>
            <select name="confidenceLevel">
              <option value="">—</option>
              <option value="high" ${disease && disease.confidenceLevel === 'high' ? 'selected' : ''}>عالٍ</option>
              <option value="medium" ${disease && disease.confidenceLevel === 'medium' ? 'selected' : ''}>متوسط</option>
              <option value="low" ${disease && disease.confidenceLevel === 'low' ? 'selected' : ''}>منخفض</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>وصف مختصر</label>
          <textarea name="shortDescription" rows="2">${disease ? escapeHtml(disease.shortDescription || '') : ''}</textarea>
        </div>
        <div class="form-group">
          <label>التعريف</label>
          <textarea name="definition" rows="3">${disease ? escapeHtml(disease.definition || '') : ''}</textarea>
        </div>
        <div class="form-group">
          <label>عوامل الخطر</label>
          <textarea name="riskFactors" rows="3">${disease ? escapeHtml(disease.riskFactors || '') : ''}</textarea>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>الحالة</label>
            <select name="contentStatus">
              <option value="draft" ${disease && disease.contentStatus === 'draft' ? 'selected' : ''}>Draft</option>
              <option value="review" ${disease && disease.contentStatus === 'review' ? 'selected' : ''}>Review</option>
              <option value="published" ${disease && disease.contentStatus === 'published' ? 'selected' : ''}>Published</option>
              <option value="archived" ${disease && disease.contentStatus === 'archived' ? 'selected' : ''}>Archived</option>
            </select>
          </div>
          <div class="form-group">
            <label><input type="checkbox" name="isActive" ${!disease || disease.isActive ? 'checked' : ''}> Active</label>
          </div>
        </div>
        <div class="form-actions">
          <a href="#/admin/diseases" class="btn btn-secondary">${I18N.t('admin.cancel')}</a>
          <button type="submit" class="btn btn-primary">${I18N.t('admin.save')}</button>
        </div>
      </form>
      ${disease ? `
        <div class="card" style="margin-top:20px;border-right-color:#dc2626">
          <div class="card-head"><h2>${I18N.t('admin.delete')}</h2></div>
          <div class="card-body">
            <button onclick="deleteDis('${disease.id}')" class="btn btn-danger">${I18N.t('admin.delete')}</button>
          </div>
        </div>
      ` : ''}
    </main>
  `;
  render(html);
}

function saveDis(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    name: f.name.value,
    scientificName: f.scientificName.value || null,
    departmentId: f.departmentId.value || null,
    shortDescription: f.shortDescription.value || null,
    definition: f.definition.value || null,
    riskFactors: f.riskFactors.value || null,
    icdCode: f.icdCode.value || null,
    sourceId: f.sourceId.value || null,
    confidenceLevel: f.confidenceLevel.value || null,
    contentStatus: f.contentStatus.value,
    isActive: f.isActive.checked
  };
  if (id) {
    DB.updateDisease(id, data);
  } else {
    DB.createDisease(data);
  }
  window.location.hash = '/admin/diseases';
  return false;
}

function renderAdminDrugs() {
  const drugs = DB.listDrugs(false);
  const html = `
    ${adminNavBar('drugs')}
    <main class="container">
      <div class="page-head">
        <div><h1>${I18N.t('admin.drugs')}</h1></div>
        <a href="#/admin/drugs/new" class="btn btn-success">+ ${I18N.t('admin.add_new')}</a>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>${I18N.t('admin.name')}</th><th>Brand</th><th>${I18N.t('admin.status')}</th><th>${I18N.t('admin.actions')}</th></tr></thead>
          <tbody>${drugs.map(d => `
            <tr>
              <td><a href="#/admin/drugs/edit/${d.id}"><strong>${escapeHtml(d.genericName)}</strong></a></td>
              <td>${escapeHtml(d.brandNames || '—')}</td>
              <td><span class="badge badge-${d.contentStatus}">${d.contentStatus}</span></td>
              <td>
                <a href="#/admin/drugs/edit/${d.id}" class="btn btn-sm btn-primary">${I18N.t('admin.edit')}</a>
                <button onclick="deleteDrug('${d.id}')" class="btn btn-sm btn-danger">${I18N.t('admin.delete')}</button>
              </td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>
  `;
  render(html);
}

function deleteDrug(id) {
  if (!confirm(I18N.t('admin.confirm_delete'))) return;
  DB.deleteDrug(id);
  router();
}

function renderAdminDrugForm(id) {
  const drug = id ? DB.getDrug(id) : null;
  const html = `
    ${adminNavBar('drugs')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/admin/drugs" class="back-link">← ${I18N.t('admin.drugs')}</a>
          <h1>${drug ? I18N.t('admin.edit') : I18N.t('admin.add_new')}</h1>
        </div>
      </div>
      <form class="form-card" onsubmit="return saveDrug(event, '${id || ''}')">
        <div class="form-grid">
          <div class="form-group"><label>الاسم العلمي *</label><input type="text" name="genericName" required value="${drug ? escapeHtml(drug.genericName) : ''}"></div>
          <div class="form-group"><label>الأسماء التجارية</label><input type="text" name="brandNames" value="${drug ? escapeHtml(drug.brandNames || '') : ''}"></div>
          <div class="form-group"><label>الفئة</label><input type="text" name="category" value="${drug ? escapeHtml(drug.category || '') : ''}"></div>
          <div class="form-group"><label>الجرعة</label><input type="text" name="dosage" value="${drug ? escapeHtml(drug.dosage || '') : ''}"></div>
          <div class="form-group"><label>طريق الإعطاء</label><input type="text" name="route" value="${drug ? escapeHtml(drug.route || '') : ''}"></div>
          <div class="form-group"><label>التكرار</label><input type="text" name="frequency" value="${drug ? escapeHtml(drug.frequency || '') : ''}"></div>
        </div>
        <div class="form-group"><label>الاستطباب</label><textarea name="indication" rows="2">${drug ? escapeHtml(drug.indication || '') : ''}</textarea></div>
        <div class="form-group"><label>موانع الاستعمال</label><textarea name="contraindications" rows="2">${drug ? escapeHtml(drug.contraindications || '') : ''}</textarea></div>
        <div class="form-group"><label>تحذيرات</label><textarea name="warnings" rows="2">${drug ? escapeHtml(drug.warnings || '') : ''}</textarea></div>
        <div class="form-group"><label>آثار جانبية</label><textarea name="sideEffects" rows="2">${drug ? escapeHtml(drug.sideEffects || '') : ''}</textarea></div>
        <div class="form-group"><label>تداخلات</label><textarea name="interactions" rows="2">${drug ? escapeHtml(drug.interactions || '') : ''}</textarea></div>
        <div class="form-group"><label>البدائل</label><textarea name="alternatives" rows="2">${drug ? escapeHtml(drug.alternatives || '') : ''}</textarea></div>
        <div class="form-grid">
          <div class="form-group"><label>الأطفال</label><input type="text" name="pediatricUse" value="${drug ? escapeHtml(drug.pediatricUse || '') : ''}"></div>
          <div class="form-group"><label>الحمل</label><input type="text" name="pregnancy" value="${drug ? escapeHtml(drug.pregnancy || '') : ''}"></div>
          <div class="form-group"><label>الكلوى</label><input type="text" name="renal" value="${drug ? escapeHtml(drug.renal || '') : ''}"></div>
          <div class="form-group"><label>الكبد</label><input type="text" name="hepatic" value="${drug ? escapeHtml(drug.hepatic || '') : ''}"></div>
        </div>
        <div class="form-group">
          <label><input type="checkbox" name="isActive" ${!drug || drug.isActive ? 'checked' : ''}> Active</label>
        </div>
        <div class="form-actions">
          <a href="#/admin/drugs" class="btn btn-secondary">${I18N.t('admin.cancel')}</a>
          <button type="submit" class="btn btn-primary">${I18N.t('admin.save')}</button>
        </div>
      </form>
    </main>
  `;
  render(html);
}

function saveDrug(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    genericName: f.genericName.value,
    brandNames: f.brandNames.value || null,
    category: f.category.value || null,
    dosage: f.dosage.value || null,
    route: f.route.value || null,
    frequency: f.frequency.value || null,
    indication: f.indication.value || null,
    contraindications: f.contraindications.value || null,
    warnings: f.warnings.value || null,
    sideEffects: f.sideEffects.value || null,
    interactions: f.interactions.value || null,
    alternatives: f.alternatives.value || null,
    pediatricUse: f.pediatricUse.value || null,
    pregnancy: f.pregnancy.value || null,
    renal: f.renal.value || null,
    hepatic: f.hepatic.value || null,
    isActive: f.isActive.checked
  };
  if (id) {
    DB.updateDrug(id, data);
  } else {
    DB.createDrug(data);
  }
  window.location.hash = '/admin/drugs';
  return false;
}

function renderAdminTests() {
  const tests = DB.listTests(false);
  const html = `
    ${adminNavBar('tests')}
    <main class="container">
      <div class="page-head">
        <div><h1>${I18N.t('admin.tests')}</h1></div>
        <a href="#/admin/tests/new" class="btn btn-success">+ ${I18N.t('admin.add_new')}</a>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>${I18N.t('admin.name')}</th><th>Purpose</th><th>${I18N.t('admin.status')}</th><th>${I18N.t('admin.actions')}</th></tr></thead>
          <tbody>${tests.map(t => `
            <tr>
              <td><a href="#/admin/tests/edit/${t.id}"><strong>${escapeHtml(t.name)}</strong></a></td>
              <td><small>${escapeHtml(t.purpose || '—')}</small></td>
              <td><span class="badge badge-${t.contentStatus}">${t.contentStatus}</span></td>
              <td>
                <a href="#/admin/tests/edit/${t.id}" class="btn btn-sm btn-primary">${I18N.t('admin.edit')}</a>
                <button onclick="deleteTest('${t.id}')" class="btn btn-sm btn-danger">${I18N.t('admin.delete')}</button>
              </td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>
  `;
  render(html);
}

function deleteTest(id) {
  if (!confirm(I18N.t('admin.confirm_delete'))) return;
  DB.deleteTest(id);
  router();
}

function renderAdminTestForm(id) {
  const test = id ? DB.getTest(id) : null;
  const html = `
    ${adminNavBar('tests')}
    <main class="container">
      <div class="page-head">
        <div>
          <a href="#/admin/tests" class="back-link">← ${I18N.t('admin.tests')}</a>
          <h1>${test ? I18N.t('admin.edit') : I18N.t('admin.add_new')}</h1>
        </div>
      </div>
      <form class="form-card" onsubmit="return saveTest(event, '${id || ''}')">
        <div class="form-grid">
          <div class="form-group"><label>الاسم *</label><input type="text" name="name" required value="${test ? escapeHtml(test.name) : ''}"></div>
          <div class="form-group"><label>الاسم المختصر</label><input type="text" name="shortName" value="${test ? escapeHtml(test.shortName || '') : ''}"></div>
        </div>
        <div class="form-group"><label>الغرض</label><textarea name="purpose" rows="2">${test ? escapeHtml(test.purpose || '') : ''}</textarea></div>
        <div class="form-group"><label>المدى الطبيعي</label><textarea name="normalRange" rows="2">${test ? escapeHtml(test.normalRange || '') : ''}</textarea></div>
        <div class="form-group"><label>القيم الحرجة</label><textarea name="criticalValues" rows="2">${test ? escapeHtml(test.criticalValues || '') : ''}</textarea></div>
        <div class="form-group"><label>النتائج غير الطبيعية</label><textarea name="abnormalFindings" rows="2">${test ? escapeHtml(test.abnormalFindings || '') : ''}</textarea></div>
        <div class="form-group"><label>متى يُطلب</label><textarea name="whenToRequest" rows="2">${test ? escapeHtml(test.whenToRequest || '') : ''}</textarea></div>
        <div class="form-group">
          <label><input type="checkbox" name="isActive" ${!test || test.isActive ? 'checked' : ''}> Active</label>
        </div>
        <div class="form-actions">
          <a href="#/admin/tests" class="btn btn-secondary">${I18N.t('admin.cancel')}</a>
          <button type="submit" class="btn btn-primary">${I18N.t('admin.save')}</button>
        </div>
      </form>
    </main>
  `;
  render(html);
}

function saveTest(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    name: f.name.value,
    shortName: f.shortName.value || null,
    purpose: f.purpose.value || null,
    normalRange: f.normalRange.value || null,
    criticalValues: f.criticalValues.value || null,
    abnormalFindings: f.abnormalFindings.value || null,
    whenToRequest: f.whenToRequest.value || null,
    isActive: f.isActive.checked
  };
  if (id) {
    DB.updateTest(id, data);
  } else {
    DB.createTest(data);
  }
  window.location.hash = '/admin/tests';
  return false;
}

function renderAdminSources() {
  const sources = DB.listSources();
  const html = `
    ${adminNavBar('sources')}
    <main class="container">
      <div class="page-head"><h1>${I18N.t('admin.sources')}</h1></div>
      <form class="form-card" onsubmit="return saveSource(event)">
        <div class="form-grid">
          <div class="form-group"><label>الاسم *</label><input type="text" name="name" required></div>
          <div class="form-group"><label>الرمز</label><input type="text" name="shortCode"></div>
        </div>
        <div class="form-group"><label>الوصف</label><textarea name="description" rows="2"></textarea></div>
        <button type="submit" class="btn btn-primary">إضافة مصدر</button>
      </form>
      <div class="cards-grid" style="margin-top:20px">
        ${sources.map(s => `
          <div class="card">
            <div class="card-head"><h2>${escapeHtml(s.name)}</h2></div>
            <div class="card-body">
              <p>${escapeHtml(s.description || '')}</p>
              <button onclick="deleteSource('${s.id}')" class="btn btn-danger btn-sm">${I18N.t('admin.delete')}</button>
            </div>
          </div>
        `).join('')}
      </div>
    </main>
  `;
  render(html);
}

function saveSource(e) {
  e.preventDefault();
  const f = e.target;
  DB.createSource({
    name: f.name.value,
    shortCode: f.shortCode.value || null,
    description: f.description.value || null
  });
  router();
  return false;
}

function deleteSource(id) {
  if (!confirm(I18N.t('admin.confirm_delete'))) return;
  DB.deleteSource(id);
  router();
}

function renderAdminAudit() {
  const logs = DB.listAuditLogs(50);
  const html = `
    ${adminNavBar('audit')}
    <main class="container">
      <div class="page-head"><h1>${I18N.t('admin.audit')} (آخر 50 عملية)</h1></div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>التاريخ</th><th>المستخدم</th><th>الإجراء</th><th>النوع</th><th>الاسم</th></tr></thead>
          <tbody>${logs.map(l => `
            <tr>
              <td>${new Date(l.createdAt).toLocaleString('ar')}</td>
              <td>${escapeHtml(l.userName || '—')}</td>
              <td><span class="badge badge-${l.action}">${l.action}</span></td>
              <td>${escapeHtml(l.entityType)}</td>
              <td>${escapeHtml(l.entityName || '—')}</td>
            </tr>
          `).join('')}</tbody>
        </table>
      </div>
    </main>
  `;
  render(html);
}

function renderForbiddenPage() {
  const html = `
    ${navBar('')}
    <main class="container">
      <div class="empty-state-large">
        <div class="empty-icon">🚫</div>
        <h3>صلاحية الإدارة مطلوبة</h3>
        <p>يجب أن تكون مدير النظام للوصول لهذه الصفحة</p>
        <a href="#/home" class="btn btn-primary">العودة للرئيسية</a>
      </div>
    </main>
  `;
  render(html);
}

function renderNotFoundPage() {
  const html = `
    ${navBar('')}
    <main class="container">
      <div class="empty-state-large">
        <div class="empty-icon">🔍</div>
        <h3>404 - الصفحة غير موجودة</h3>
        <a href="#/home" class="btn btn-primary">العودة للرئيسية</a>
      </div>
    </main>
  `;
  render(html);
}

// ===== Start =====
init();
