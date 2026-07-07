// AFYA Static - Database layer (localStorage-based)
// Works entirely in browser - no backend needed

const DB_KEY = 'afya_data_v1';
const SESSION_KEY = 'afya_session_v1';
const LANG_KEY = 'afya_lang_v1';

// ===== Default Data =====
const DEFAULT_DATA = {
  users: [
    {
      id: '00000000-0000-0000-0000-000000000001',
      fullName: 'مدير النظام',
      email: 'admin@afya.local',
      role: 'dev_admin',
      passwordHash: 'admin123',
      isActive: true
    }
  ],
  sources: [
    { id: 'src-who', name: 'World Health Organization', shortCode: 'WHO', description: 'WHO Guidelines' },
    { id: 'src-moh-sd', name: 'Sudan Federal Ministry of Health', shortCode: 'MOH-SD', description: 'Sudan National Treatment Protocols' }
  ],
  departments: [
    { id: 'dept-internal', name: 'Internal Medicine', nameAr: 'الباطنة', description: 'General internal medicine', icon: '🏥', sortOrder: 1, isActive: true },
    { id: 'dept-pediatrics', name: 'Pediatrics', nameAr: 'الأطفال', description: 'Pediatric care', icon: '👶', sortOrder: 2, isActive: true },
    { id: 'dept-emergency', name: 'Emergency', nameAr: 'الطوارئ', description: 'Emergency medicine', icon: '🚑', sortOrder: 3, isActive: true },
    { id: 'dept-cardiology', name: 'Cardiology', nameAr: 'القلب', description: 'Heart diseases', icon: '❤️', sortOrder: 4, isActive: true },
    { id: 'dept-obgyn', name: 'Obstetrics & Gynecology', nameAr: 'النساء والولادة', description: "Women's health", icon: '🤰', sortOrder: 5, isActive: true },
    { id: 'dept-surgery', name: 'Surgery', nameAr: 'الجراحة', description: 'General surgery', icon: '🔬', sortOrder: 6, isActive: true },
    { id: 'dept-neurology', name: 'Neurology', nameAr: 'الأعصاب', description: 'Neurological disorders', icon: '🧠', sortOrder: 7, isActive: true },
    { id: 'dept-nephrology', name: 'Nephrology', nameAr: 'الكلى', description: 'Kidney diseases', icon: '🫘', sortOrder: 8, isActive: true },
    { id: 'dept-dermatology', name: 'Dermatology', nameAr: 'الجلدية', description: 'Skin diseases', icon: '🩹', sortOrder: 9, isActive: true },
    { id: 'dept-pulmonology', name: 'Pulmonology', nameAr: 'الصدرية', description: 'Respiratory diseases', icon: '🫁', sortOrder: 10, isActive: true },
    { id: 'dept-ophthalmology', name: 'Ophthalmology', nameAr: 'العيون', description: 'Eye diseases', icon: '👁️', sortOrder: 11, isActive: true },
    { id: 'dept-ent', name: 'ENT', nameAr: 'الأنف والأذن والحنجرة', description: 'Ear, nose, throat', icon: '👂', sortOrder: 12, isActive: true },
    { id: 'dept-infectious', name: 'Infectious Diseases', nameAr: 'الأمراض المعدية', description: 'Infectious diseases', icon: '🦠', sortOrder: 13, isActive: true }
  ],
  symptoms: [],
  diseases: [],
  drugs: [],
  tests: [],
  protocols: [],
  auditLogs: []
};

const DB = {
  load() {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) { this.save(DEFAULT_DATA); return DEFAULT_DATA; }
    try { return JSON.parse(raw); } catch (e) { this.save(DEFAULT_DATA); return DEFAULT_DATA; }
  },
  save(data) { localStorage.setItem(DB_KEY, JSON.stringify(data)); },
  reset() { this.save(DEFAULT_DATA); return DEFAULT_DATA; },

  login(email, password) {
    const data = this.load();
    const user = data.users.find(u => u.email === email && u.passwordHash === password && u.isActive);
    if (user) {
      const session = { id: user.id, name: user.fullName, email: user.email, role: user.role };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    }
    return null;
  },
  logout() { sessionStorage.removeItem(SESSION_KEY); },
  currentUser() {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  },

  listDepartments(activeOnly = false) {
    const data = this.load();
    let depts = [...data.departments].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    if (activeOnly) depts = depts.filter(d => d.isActive);
    return depts;
  },
  getDepartment(id) { return this.load().departments.find(d => d.id === id); },
  createDepartment(dept) {
    const data = this.load();
    dept.id = 'dept-' + Date.now();
    dept.createdAt = new Date().toISOString();
    data.departments.push(dept);
    this.save(data);
    this.logAudit('create', 'department', dept.id, dept.name);
    return dept;
  },
  updateDepartment(id, updates) {
    const data = this.load();
    const idx = data.departments.findIndex(d => d.id === id);
    if (idx >= 0) {
      data.departments[idx] = { ...data.departments[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save(data);
      this.logAudit('update', 'department', id, data.departments[idx].name);
      return data.departments[idx];
    }
    return null;
  },
  deleteDepartment(id) {
    const data = this.load();
    const dept = data.departments.find(d => d.id === id);
    data.departments = data.departments.filter(d => d.id !== id);
    this.save(data);
    if (dept) this.logAudit('delete', 'department', id, dept.name);
  },

  listSymptoms(activeOnly = false) {
    const data = this.load();
    let syms = [...data.symptoms];
    if (activeOnly) syms = syms.filter(s => s.isActive && s.contentStatus === 'published');
    return syms;
  },
  getSymptom(id) { return this.load().symptoms.find(s => s.id === id); },
  symptomsForDepartment(deptId) {
    return this.listSymptoms(true).filter(s => s.departments && s.departments.includes(deptId));
  },
  createSymptom(sym) {
    const data = this.load();
    sym.id = 'sym-' + Date.now();
    sym.isActive = true;
    sym.contentStatus = 'draft';
    sym.questions = sym.questions || [];
    sym.redFlags = sym.redFlags || [];
    sym.departments = sym.departments || [];
    data.symptoms.push(sym);
    this.save(data);
    this.logAudit('create', 'symptom', sym.id, sym.name);
    return sym;
  },
  updateSymptom(id, updates) {
    const data = this.load();
    const idx = data.symptoms.findIndex(s => s.id === id);
    if (idx >= 0) {
      data.symptoms[idx] = { ...data.symptoms[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save(data);
      this.logAudit('update', 'symptom', id, data.symptoms[idx].name);
      return data.symptoms[idx];
    }
    return null;
  },
  deleteSymptom(id) {
    const data = this.load();
    const sym = data.symptoms.find(s => s.id === id);
    data.symptoms = data.symptoms.filter(s => s.id !== id);
    this.save(data);
    if (sym) this.logAudit('delete', 'symptom', id, sym.name);
  },

  listDiseases(activeOnly = false) {
    const data = this.load();
    let dis = [...data.diseases];
    if (activeOnly) dis = dis.filter(d => d.isActive && d.contentStatus === 'published');
    return dis;
  },
  diseasesForDepartment(deptId) {
    return this.listDiseases(true).filter(d => d.departmentId === deptId);
  },
  getDisease(id) { return this.load().diseases.find(d => d.id === id); },
  createDisease(disease) {
    const data = this.load();
    disease.id = 'dis-' + Date.now();
    disease.isActive = disease.isActive !== undefined ? disease.isActive : true;
    disease.contentStatus = disease.contentStatus || 'draft';
    disease.symptoms = disease.symptoms || [];
    disease.redFlags = disease.redFlags || [];
    disease.historyQuestions = disease.historyQuestions || [];
    disease.examinations = disease.examinations || [];
    disease.differentials = disease.differentials || [];
    disease.tests = disease.tests || [];
    disease.drugs = disease.drugs || [];
    disease.complications = disease.complications || [];
    data.diseases.push(disease);
    this.save(data);
    this.logAudit('create', 'disease', disease.id, disease.name);
    return disease;
  },
  updateDisease(id, updates) {
    const data = this.load();
    const idx = data.diseases.findIndex(d => d.id === id);
    if (idx >= 0) {
      data.diseases[idx] = { ...data.diseases[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save(data);
      this.logAudit('update', 'disease', id, data.diseases[idx].name);
      return data.diseases[idx];
    }
    return null;
  },
  deleteDisease(id) {
    const data = this.load();
    const dis = data.diseases.find(d => d.id === id);
    data.diseases = data.diseases.filter(d => d.id !== id);
    this.save(data);
    if (dis) this.logAudit('delete', 'disease', id, dis.name);
  },

  suggestDiseases(selectedSymptomIds) {
    if (!selectedSymptomIds || selectedSymptomIds.length === 0) return [];
    const diseases = this.listDiseases(true);
    const suggestions = [];
    for (const disease of diseases) {
      const diseaseSymptomIds = (disease.symptoms || []).map(s => s.symptomId);
      const matched = diseaseSymptomIds.filter(id => selectedSymptomIds.includes(id));
      const missing = diseaseSymptomIds.filter(id => !selectedSymptomIds.includes(id));
      if (matched.length === 0) continue;
      const totalDiseaseSymptoms = diseaseSymptomIds.length || 1;
      const score = Math.round((matched.length / totalDiseaseSymptoms) * 100);
      const allSymptoms = this.listSymptoms();
      const matchedNames = matched.map(id => (allSymptoms.find(s => s.id === id) || {}).name).filter(Boolean);
      const missingNames = missing.map(id => (allSymptoms.find(s => s.id === id) || {}).name).filter(Boolean);
      suggestions.push({
        disease, score,
        matchedSymptoms: matchedNames,
        missingSymptoms: missingNames,
        redFlags: (disease.redFlags || []).map(r => r.text),
        recommendedTests: (disease.tests || []).map(t => t.name)
      });
    }
    suggestions.sort((a, b) => b.score - a.score);
    return suggestions;
  },

  listDrugs(activeOnly = false) {
    const data = this.load();
    let drugs = [...data.drugs];
    if (activeOnly) drugs = drugs.filter(d => d.isActive);
    return drugs;
  },
  getDrug(id) { return this.load().drugs.find(d => d.id === id); },
  createDrug(drug) {
    const data = this.load();
    drug.id = 'drug-' + Date.now();
    drug.isActive = true;
    drug.contentStatus = 'draft';
    data.drugs.push(drug);
    this.save(data);
    this.logAudit('create', 'drug', drug.id, drug.genericName);
    return drug;
  },
  updateDrug(id, updates) {
    const data = this.load();
    const idx = data.drugs.findIndex(d => d.id === id);
    if (idx >= 0) {
      data.drugs[idx] = { ...data.drugs[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save(data);
      this.logAudit('update', 'drug', id, data.drugs[idx].genericName);
      return data.drugs[idx];
    }
    return null;
  },
  deleteDrug(id) {
    const data = this.load();
    const drug = data.drugs.find(d => d.id === id);
    data.drugs = data.drugs.filter(d => d.id !== id);
    this.save(data);
    if (drug) this.logAudit('delete', 'drug', id, drug.genericName);
  },

  listTests(activeOnly = false) {
    const data = this.load();
    let tests = [...data.tests];
    if (activeOnly) tests = tests.filter(t => t.isActive);
    return tests;
  },
  getTest(id) { return this.load().tests.find(t => t.id === id); },
  createTest(test) {
    const data = this.load();
    test.id = 'test-' + Date.now();
    test.isActive = true;
    test.contentStatus = 'draft';
    data.tests.push(test);
    this.save(data);
    this.logAudit('create', 'test', test.id, test.name);
    return test;
  },
  updateTest(id, updates) {
    const data = this.load();
    const idx = data.tests.findIndex(t => t.id === id);
    if (idx >= 0) {
      data.tests[idx] = { ...data.tests[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save(data);
      this.logAudit('update', 'test', id, data.tests[idx].name);
      return data.tests[idx];
    }
    return null;
  },
  deleteTest(id) {
    const data = this.load();
    const test = data.tests.find(t => t.id === id);
    data.tests = data.tests.filter(t => t.id !== id);
    this.save(data);
    if (test) this.logAudit('delete', 'test', id, test.name);
  },

  listSources() { return this.load().sources; },
  createSource(source) {
    const data = this.load();
    source.id = 'src-' + Date.now();
    source.isActive = true;
    data.sources.push(source);
    this.save(data);
    this.logAudit('create', 'source', source.id, source.name);
    return source;
  },
  deleteSource(id) {
    const data = this.load();
    const src = data.sources.find(s => s.id === id);
    data.sources = data.sources.filter(s => s.id !== id);
    this.save(data);
    if (src) this.logAudit('delete', 'source', id, src.name);
  },

  search(query) {
    if (!query || !query.trim()) return { diseases: [], drugs: [], tests: [] };
    const q = query.toLowerCase();
    return {
      diseases: this.listDiseases(true).filter(d =>
        d.name.toLowerCase().includes(q) ||
        (d.scientificName || '').toLowerCase().includes(q) ||
        (d.shortDescription || '').toLowerCase().includes(q)
      ),
      drugs: this.listDrugs(true).filter(d =>
        d.genericName.toLowerCase().includes(q) ||
        (d.brandNames || '').toLowerCase().includes(q)
      ),
      tests: this.listTests(true).filter(t =>
        t.name.toLowerCase().includes(q) ||
        (t.shortName || '').toLowerCase().includes(q)
      )
    };
  },

  logAudit(action, entityType, entityId, entityName) {
    const data = this.load();
    const user = this.currentUser();
    data.auditLogs.unshift({
      id: Date.now(),
      userId: user ? user.id : null,
      userName: user ? user.name : 'system',
      action, entityType, entityId, entityName,
      createdAt: new Date().toISOString()
    });
    if (data.auditLogs.length > 500) data.auditLogs = data.auditLogs.slice(0, 500);
    this.save(data);
  },
  listAuditLogs(limit = 50) { return this.load().auditLogs.slice(0, limit); },

  stats() {
    const data = this.load();
    return {
      departments: data.departments.filter(d => d.isActive).length,
      diseases: data.diseases.filter(d => d.isActive && d.contentStatus === 'published').length,
      symptoms: data.symptoms.filter(s => s.isActive && s.contentStatus === 'published').length,
      drugs: data.drugs.filter(d => d.isActive).length,
      tests: data.tests.filter(t => t.isActive).length,
      protocols: data.protocols.length,
      sources: data.sources.length,
      auditLogs: data.auditLogs.length
    };
  }
};

const I18N = {
  current() { return localStorage.getItem(LANG_KEY) || 'ar'; },
  set(lang) { localStorage.setItem(LANG_KEY, lang); },
  toggle() { this.set(this.current() === 'ar' ? 'en' : 'ar'); },
  t(key) {
    const lang = this.current();
    const dict = TRANSLATIONS[key] || {};
    return dict[lang] || dict.ar || key;
  },
  dir() { return this.current() === 'ar' ? 'rtl' : 'ltr'; },
  isAr() { return this.current() === 'ar'; }
};

const TRANSLATIONS = {
  'app.name': { ar: 'عافية', en: 'AFYA' },
  'app.tagline': { ar: 'منصة الذكاء الطبي للأطباء', en: 'Clinical Assistant Platform for Doctors' },
  'nav.home': { ar: 'الرئيسية', en: 'Home' },
  'nav.workflow': { ar: 'التقييم السريري', en: 'Clinical Workflow' },
  'nav.admin': { ar: 'لوحة الإدارة', en: 'Admin' },
  'nav.logout': { ar: 'خروج', en: 'Logout' },
  'nav.search': { ar: 'بحث', en: 'Search' },
  'auth.login': { ar: 'تسجيل الدخول', en: 'Login' },
  'auth.email': { ar: 'البريد الإلكتروني', en: 'Email' },
  'auth.password': { ar: 'كلمة المرور', en: 'Password' },
  'auth.login_btn': { ar: 'دخول', en: 'Sign In' },
  'auth.error': { ar: 'بيانات الاعتماد غير صحيحة', en: 'Invalid credentials' },
  'home.title': { ar: 'الأقسام الطبية', en: 'Medical Departments' },
  'home.subtitle': { ar: 'اختر القسم لبدء التقييم السريري', en: 'Select a department to start clinical assessment' },
  'home.stats.depts': { ar: 'الأقسام', en: 'Departments' },
  'home.stats.diseases': { ar: 'الأمراض', en: 'Diseases' },
  'home.stats.symptoms': { ar: 'الأعراض', en: 'Symptoms' },
  'home.stats.drugs': { ar: 'الأدوية', en: 'Drugs' },
  'wf.step1': { ar: 'الخطوة 1: اختر القسم', en: 'Step 1: Select Department' },
  'wf.step2': { ar: 'الخطوة 2: اختر العرض', en: 'Step 2: Select Symptom' },
  'wf.step3': { ar: 'الخطوة 3: تفاصيل العرض', en: 'Step 3: Symptom Details' },
  'wf.step4': { ar: 'الخطوة 4: الأمراض المحتملة', en: 'Step 4: Probable Diseases' },
  'wf.select_dept': { ar: 'اختر القسم', en: 'Select Department' },
  'wf.select_symptom': { ar: 'اختر العرض', en: 'Select Symptom' },
  'wf.answer_questions': { ar: 'أجب على الأسئلة', en: 'Answer Questions' },
  'wf.view_results': { ar: 'عرض النتائج', en: 'View Results' },
  'wf.no_symptoms': { ar: 'لا توجد أعراض لهذا القسم', en: 'No symptoms for this department' },
  'wf.match_score': { ar: 'نسبة المطابقة', en: 'Match Score' },
  'wf.evidence': { ar: 'الأدلة الداعمة', en: 'Supporting Evidence' },
  'wf.missing': { ar: 'معلومات ناقصة', en: 'Missing Information' },
  'wf.red_flags': { ar: 'علامات الخطر', en: 'Red Flags' },
  'wf.recommended_tests': { ar: 'الفحوصات الموصى بها', en: 'Recommended Tests' },
  'wf.view_disease': { ar: 'تفاصيل المرض', en: 'Disease Details' },
  'wf.no_results': { ar: 'لا توجد أمراض مطابقة', en: 'No matching diseases' },
  'disease.definition': { ar: 'التعريف', en: 'Definition' },
  'disease.risk_factors': { ar: 'عوامل الخطر', en: 'Risk Factors' },
  'disease.symptoms': { ar: 'الأعراض', en: 'Symptoms' },
  'disease.red_flags': { ar: 'علامات الخطر', en: 'Red Flags' },
  'disease.history_questions': { ar: 'أسئلة التاريخ المرضي', en: 'History Questions' },
  'disease.examination': { ar: 'الفحص السريري', en: 'Physical Examination' },
  'disease.differentials': { ar: 'التشخيص التفريقي', en: 'Differential Diagnosis' },
  'disease.tests': { ar: 'الفحوصات', en: 'Tests' },
  'disease.treatment': { ar: 'العلاج', en: 'Treatment' },
  'disease.complications': { ar: 'المضاعفات', en: 'Complications' },
  'disease.protocol': { ar: 'البروتوكول', en: 'Protocol' },
  'disease.icd': { ar: 'كود ICD', en: 'ICD Code' },
  'admin.dashboard': { ar: 'لوحة التحكم', en: 'Dashboard' },
  'admin.departments': { ar: 'الأقسام', en: 'Departments' },
  'admin.symptoms': { ar: 'الأعراض', en: 'Symptoms' },
  'admin.diseases': { ar: 'الأمراض', en: 'Diseases' },
  'admin.drugs': { ar: 'الأدوية', en: 'Drugs' },
  'admin.tests': { ar: 'الفحوصات', en: 'Tests' },
  'admin.protocols': { ar: 'البروتوكولات', en: 'Protocols' },
  'admin.sources': { ar: 'المصادر', en: 'Sources' },
  'admin.audit': { ar: 'سجل التدقيق', en: 'Audit Log' },
  'admin.add_new': { ar: 'إضافة جديد', en: 'Add New' },
  'admin.edit': { ar: 'تعديل', en: 'Edit' },
  'admin.delete': { ar: 'حذف', en: 'Delete' },
  'admin.save': { ar: 'حفظ', en: 'Save' },
  'admin.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'admin.publish': { ar: 'نشر', en: 'Publish' },
  'admin.name': { ar: 'الاسم', en: 'Name' },
  'admin.status': { ar: 'الحالة', en: 'Status' },
  'admin.actions': { ar: 'إجراءات', en: 'Actions' },
  'admin.confirm_delete': { ar: 'هل أنت متأكد من الحذف؟', en: 'Are you sure?' },
  'admin.back': { ar: 'رجوع', en: 'Back' },
  'status.draft': { ar: 'مسودة', en: 'Draft' },
  'status.published': { ar: 'منشور', en: 'Published' },
  'status.archived': { ar: 'مؤرشف', en: 'Archived' },
  'status.review': { ar: 'قيد المراجعة', en: 'In Review' },
  'common.search_placeholder': { ar: 'ابحث عن مرض، دواء، فحص...', en: 'Search disease, drug, test...' },
  'common.no_results': { ar: 'لا توجد نتائج', en: 'No results' }
};

function escapeHtml(s) {
  if (s == null) return '';
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ===== Seed Medical Data (default symptoms + diseases + drugs + tests) =====
function seedMedicalData() {
  const data = DB.load();
  if (data.symptoms.length > 0) return; // already seeded

  // Symptoms
  data.symptoms = [
    {
      id: 'sym-chest-pain', name: 'Chest Pain', shortName: 'CP', description: 'Pain or discomfort in the chest',
      isActive: true, contentStatus: 'published', sortOrder: 1,
      departments: ['dept-cardiology', 'dept-emergency', 'dept-internal'],
      redFlags: [
        { text: 'Severe chest pain radiating to left arm/jaw', severity: 'high' },
        { text: 'Chest pain with shortness of breath and sweating', severity: 'high' },
        { text: 'Chest pain with syncope', severity: 'high' }
      ],
      questions: [
        { id: 'q-cp-loc', key: 'location', text: 'Location of pain?', options: [
          { text: 'Central', value: 'central' }, { text: 'Upper', value: 'upper' }, { text: 'Lower', value: 'lower' },
          { text: 'Right side', value: 'right' }, { text: 'Left side', value: 'left' }, { text: 'Diffuse', value: 'diffuse' }
        ]},
        { id: 'q-cp-quality', key: 'quality', text: 'Quality of pain?', options: [
          { text: 'Pressure', value: 'pressure' }, { text: 'Burning', value: 'burning' }, { text: 'Stabbing', value: 'stabbing' },
          { text: 'Aching', value: 'aching' }, { text: 'Tightness', value: 'tightness' }
        ]},
        { id: 'q-cp-radiation', key: 'radiation', text: 'Radiation?', options: [
          { text: 'Left arm', value: 'left_arm' }, { text: 'Right arm', value: 'right_arm' }, { text: 'Jaw', value: 'jaw' },
          { text: 'Back', value: 'back' }, { text: 'Shoulder', value: 'shoulder' }, { text: 'No radiation', value: 'none' }
        ]},
        { id: 'q-cp-timing', key: 'timing', text: 'Onset timing?', options: [
          { text: 'Sudden', value: 'sudden' }, { text: 'Gradual', value: 'gradual' },
          { text: 'Minutes', value: 'minutes' }, { text: 'Hours', value: 'hours' }, { text: 'Days', value: 'days' }
        ]},
        { id: 'q-cp-trigger', key: 'trigger', text: 'Triggers?', options: [
          { text: 'Exertion', value: 'exertion' }, { text: 'Food', value: 'food' }, { text: 'Breathing', value: 'breathing' },
          { text: 'Lying down', value: 'lying' }, { text: 'Stress', value: 'stress' }
        ]},
        { id: 'q-cp-associated', key: 'associated', text: 'Associated symptoms?', options: [
          { text: 'Dyspnea', value: 'dyspnea' }, { text: 'Sweating', value: 'sweating' }, { text: 'Nausea', value: 'nausea' },
          { text: 'Palpitations', value: 'palpitations' }, { text: 'Dizziness', value: 'dizziness' }, { text: 'Fever', value: 'fever' }
        ]}
      ]
    },
    {
      id: 'sym-dyspnea', name: 'Shortness of Breath', shortName: 'SOB', description: 'Difficulty breathing',
      isActive: true, contentStatus: 'published', sortOrder: 2,
      departments: ['dept-cardiology', 'dept-pulmonology', 'dept-emergency'],
      redFlags: [
        { text: 'SpO2 < 92%', severity: 'high' },
        { text: 'Respiratory rate > 30', severity: 'high' }
      ],
      questions: [
        { id: 'q-sob-onset', key: 'onset', text: 'Onset?', options: [
          { text: 'Sudden', value: 'sudden' }, { text: 'Gradual', value: 'gradual' }, { text: 'Chronic', value: 'chronic' }
        ]},
        { id: 'q-sob-position', key: 'position', text: 'Worse in position?', options: [
          { text: 'Lying flat (orthopnea)', value: 'orthopnea' }, { text: 'Upright', value: 'upright' }, { text: 'No difference', value: 'none' }
        ]},
        { id: 'q-sob-exertion', key: 'exertion', text: 'With exertion?', options: [
          { text: 'Yes, mild exertion', value: 'mild' }, { text: 'Yes, moderate', value: 'moderate' },
          { text: 'Yes, severe', value: 'severe' }, { text: 'At rest', value: 'rest' }
        ]}
      ]
    },
    {
      id: 'sym-fever', name: 'Fever', shortName: 'Fever', description: 'Elevated body temperature',
      isActive: true, contentStatus: 'published', sortOrder: 3,
      departments: ['dept-internal', 'dept-infectious', 'dept-pediatrics', 'dept-emergency'],
      redFlags: [
        { text: 'Fever > 40°C', severity: 'high' },
        { text: 'Fever with altered mental status', severity: 'high' },
        { text: 'Fever with neck stiffness', severity: 'high' }
      ],
      questions: [
        { id: 'q-f-temp', key: 'temperature', text: 'Maximum temperature?', options: [
          { text: '37.5-38°C (low)', value: 'low' }, { text: '38-39°C (moderate)', value: 'moderate' },
          { text: '39-40°C (high)', value: 'high' }, { text: '> 40°C (critical)', value: 'critical' }
        ]},
        { id: 'q-f-pattern', key: 'pattern', text: 'Fever pattern?', options: [
          { text: 'Continuous', value: 'continuous' }, { text: 'Intermittent', value: 'intermittent' },
          { text: 'Remittent', value: 'remittent' }, { text: 'Stepwise', value: 'stepwise' }
        ]},
        { id: 'q-f-duration', key: 'duration', text: 'Duration?', options: [
          { text: '< 3 days', value: 'acute' }, { text: '3-7 days', value: 'subacute' },
          { text: '> 7 days', value: 'prolonged' }, { text: '> 14 days', value: 'chronic' }
        ]}
      ]
    },
    {
      id: 'sym-headache', name: 'Headache', shortName: 'Headache', description: 'Pain in the head',
      isActive: true, contentStatus: 'published', sortOrder: 4,
      departments: ['dept-neurology', 'dept-internal', 'dept-emergency'],
      redFlags: [
        { text: 'Worst headache of life (thunderclap)', severity: 'high' },
        { text: 'Headache with neck stiffness', severity: 'high' },
        { text: 'Headache with focal neurological deficit', severity: 'high' }
      ],
      questions: [
        { id: 'q-h-loc', key: 'location', text: 'Location?', options: [
          { text: 'Frontal', value: 'frontal' }, { text: 'Temporal', value: 'temporal' },
          { text: 'Occipital', value: 'occipital' }, { text: 'Periorbital', value: 'periorbital' },
          { text: 'Generalized', value: 'generalized' }, { text: 'Unilateral', value: 'unilateral' }
        ]},
        { id: 'q-h-quality', key: 'quality', text: 'Quality?', options: [
          { text: 'Throbbing', value: 'throbbing' }, { text: 'Pressure', value: 'pressure' },
          { text: 'Stabbing', value: 'stabbing' }, { text: 'Dull', value: 'dull' }
        ]}
      ]
    },
    {
      id: 'sym-abdominal-pain', name: 'Abdominal Pain', shortName: 'AP', description: 'Pain in the abdomen',
      isActive: true, contentStatus: 'published', sortOrder: 5,
      departments: ['dept-internal', 'dept-surgery', 'dept-emergency'],
      redFlags: [
        { text: 'Severe abdominal rigidity', severity: 'high' },
        { text: 'Abdominal pain with hematemesis', severity: 'high' },
        { text: 'Abdominal pain with high fever', severity: 'high' }
      ],
      questions: [
        { id: 'q-ap-loc', key: 'location', text: 'Location?', options: [
          { text: 'Right upper quadrant', value: 'ruq' }, { text: 'Right lower quadrant', value: 'rlq' },
          { text: 'Left upper quadrant', value: 'luq' }, { text: 'Left lower quadrant', value: 'llq' },
          { text: 'Epigastric', value: 'epigastric' }, { text: 'Generalized', value: 'generalized' }
        ]}
      ]
    }
  ];

  // Diseases
  data.diseases = [
    {
      id: 'dis-acs', name: 'Acute Coronary Syndrome', scientificName: 'Myocardial Infarction',
      departmentId: 'dept-cardiology',
      shortDescription: 'Heart attack due to blocked coronary artery',
      definition: 'Acute reduction of coronary blood flow leading to myocardial ischemia and necrosis',
      riskFactors: 'Age, smoking, hypertension, diabetes, hyperlipidemia, family history, obesity',
      populationAtRisk: 'Males > 45, females > 55, diabetics, hypertensives',
      icdCode: 'I21', confidenceLevel: 'high', sourceId: 'src-who',
      isActive: true, contentStatus: 'published',
      symptoms: [
        { symptomId: 'sym-chest-pain', importance: 'important' },
        { symptomId: 'sym-dyspnea', importance: 'common' }
      ],
      redFlags: [
        { text: 'Severe chest pain > 30 minutes', severity: 'high' },
        { text: 'Hypotension, pulmonary edema', severity: 'high' }
      ],
      historyQuestions: [
        'Onset, duration, radiation of pain?',
        'Associated symptoms: sweating, nausea, dyspnea?',
        'Previous cardiac history?',
        'Risk factors: smoking, diabetes, hypertension?'
      ],
      examinations: [
        'Vital signs: BP, HR, RR, SpO2',
        'Auscultation: heart sounds, lung crackles',
        'JVP, peripheral edema',
        'EKG'
      ],
      differentials: [
        { name: 'Aortic dissection', feature: 'Tearing pain, BP difference between arms' },
        { name: 'Pulmonary embolism', feature: 'Pleuritic pain, dyspnea, hypoxia' },
        { name: 'Pericarditis', feature: 'Positional pain, friction rub' },
        { name: 'GERD', feature: 'Burning, relieved by antacids' }
      ],
      tests: [
        { name: 'EKG', type: 'initial' },
        { name: 'Troponin I/T', type: 'confirmatory' },
        { name: 'CK-MB', type: 'confirmatory' },
        { name: 'CBC, BMP', type: 'initial' },
        { name: 'Chest X-ray', type: 'initial' },
        { name: 'Echocardiography', type: 'severity' }
      ],
      drugs: [
        { name: 'Aspirin 300mg PO', type: 'first_line', dosage: '300mg loading', duration: 'then 75mg/day' },
        { name: 'Clopidogrel', type: 'first_line', dosage: '300-600mg loading', duration: '75mg/day' },
        { name: 'Atorvastatin', type: 'first_line', dosage: '80mg', duration: 'lifelong' },
        { name: 'Metoprolol', type: 'first_line', dosage: '25-50mg', duration: 'lifelong' }
      ],
      complications: [
        { text: 'Arrhythmias (VT, VF)', severity: 'high' },
        { text: 'Heart failure', severity: 'high' },
        { text: 'Cardiogenic shock', severity: 'high' }
      ],
      protocol: {
        name: 'ACS Protocol', version: '1.0',
        steps: '1. Call cardiology immediately\n2. EKG within 10 minutes\n3. Aspirin 300mg PO\n4. Clopidogrel 300-600mg\n5. Atorvastatin 80mg\n6. Consider PCI/thrombolysis\n7. Monitor in CCU',
        warnings: 'Time is muscle - door-to-balloon < 90 minutes'
      }
    },
    {
      id: 'dis-heart-failure', name: 'Heart Failure', scientificName: 'Congestive Heart Failure',
      departmentId: 'dept-cardiology',
      shortDescription: 'Heart cannot pump enough blood to meet body needs',
      definition: 'Clinical syndrome due to structural/functional cardiac dysfunction',
      riskFactors: 'CAD, hypertension, diabetes, valvular disease, cardiomyopathy',
      icdCode: 'I50', confidenceLevel: 'high', sourceId: 'src-who',
      isActive: true, contentStatus: 'published',
      symptoms: [
        { symptomId: 'sym-dyspnea', importance: 'important' },
        { symptomId: 'sym-chest-pain', importance: 'common' }
      ],
      redFlags: [
        { text: 'Acute pulmonary edema', severity: 'high' },
        { text: 'Hypotension with congestion', severity: 'high' }
      ],
      historyQuestions: ['Orthopnea? PND?', 'Edema progression?', 'Weight gain?', 'Exercise tolerance?'],
      examinations: ['JVP elevated', 'Bilateral crackles', 'S3 gallop', 'Peripheral edema'],
      differentials: [
        { name: 'COPD exacerbation', feature: 'Wheezing, smoking history' },
        { name: 'Pneumonia', feature: 'Fever, productive cough' }
      ],
      tests: [
        { name: 'EKG', type: 'initial' },
        { name: 'Echocardiography (LVEF)', type: 'confirmatory' },
        { name: 'BNP/NT-proBNP', type: 'confirmatory' },
        { name: 'Chest X-ray', type: 'initial' }
      ],
      drugs: [
        { name: 'Furosemide', type: 'first_line', dosage: '20-80mg IV', duration: 'as needed' },
        { name: 'Enalapril/Lisinopril', type: 'first_line', dosage: '2.5-20mg', duration: 'lifelong' },
        { name: 'Carvedilol', type: 'first_line', dosage: '3.125-25mg BID', duration: 'lifelong' },
        { name: 'Spironolactone', type: 'first_line', dosage: '25-50mg', duration: 'lifelong' }
      ],
      complications: [
        { text: 'Pulmonary edema', severity: 'high' },
        { text: 'Arrhythmias', severity: 'medium' }
      ],
      protocol: {
        name: 'CHF Exacerbation Protocol', version: '1.0',
        steps: '1. Sit patient upright\n2. Oxygen via face mask\n3. IV Furosemide\n4. Nitrates if BP allows\n5. Consider NIV (CPAP)\n6. Identify and treat trigger',
        warnings: 'Monitor K+, renal function with diuretics'
      }
    },
    {
      id: 'dis-malaria', name: 'Malaria (Falciparum)', scientificName: 'Plasmodium falciparum infection',
      departmentId: 'dept-infectious',
      shortDescription: 'Mosquito-borne parasitic disease',
      definition: 'Systemic infection caused by Plasmodium parasites',
      riskFactors: 'Mosquito exposure, no bed net, pregnancy, children < 5',
      icdCode: 'B54', confidenceLevel: 'high', sourceId: 'src-moh-sd',
      isActive: true, contentStatus: 'published',
      symptoms: [
        { symptomId: 'sym-fever', importance: 'important' },
        { symptomId: 'sym-headache', importance: 'common' }
      ],
      redFlags: [
        { text: 'Cerebral malaria (seizures, coma)', severity: 'high' },
        { text: 'Severe anemia (Hb < 5)', severity: 'high' },
        { text: 'Acute kidney injury', severity: 'high' }
      ],
      historyQuestions: ['Travel to endemic area?', 'Fever pattern: cyclical?', 'Bed net use?', 'Previous malaria episodes?'],
      examinations: ['Vital signs, temperature', 'Pallor, jaundice', 'Splenomegaly', 'Mental status'],
      differentials: [
        { name: 'Typhoid fever', feature: 'Stepwise fever, rose spots' },
        { name: 'Dengue', feature: 'Retro-orbital pain, thrombocytopenia' }
      ],
      tests: [
        { name: 'Thick & thin blood film', type: 'confirmatory' },
        { name: 'RDT (Rapid Diagnostic Test)', type: 'confirmatory' },
        { name: 'CBC (anemia)', type: 'initial' },
        { name: 'LFTs, RFTs', type: 'severity' }
      ],
      drugs: [
        { name: 'Artemether + Lumefantrine (ACT)', type: 'first_line', dosage: '4 tabs BID x 3 days', duration: '3 days' },
        { name: 'Artesunate IV', type: 'first_line', dosage: '2.4mg/kg at 0,12,24h', duration: 'severe malaria' },
        { name: 'Quinine', type: 'alternative', dosage: '10mg/kg TID', duration: '7 days' }
      ],
      complications: [
        { text: 'Severe anemia', severity: 'high' },
        { text: 'Cerebral malaria', severity: 'high' },
        { text: 'Acute kidney injury', severity: 'high' }
      ],
      protocol: {
        name: 'Malaria Treatment Protocol', version: '1.0',
        steps: '1. Confirm with blood film/RDT\n2. Assess severity\n3. Uncomplicated: ACT (Coartem) x 3 days\n4. Severe: IV Artesunate immediately\n5. Monitor Hb, GCS, urine output',
        warnings: 'Pregnant women: IV Artesunate first-line'
      }
    },
    {
      id: 'dis-typhoid', name: 'Typhoid Fever', scientificName: 'Salmonella typhi infection',
      departmentId: 'dept-infectious',
      shortDescription: 'Bacterial infection from contaminated water/food',
      definition: 'Systemic infection caused by Salmonella typhi',
      riskFactors: 'Unsafe water, contaminated food, poor sanitation',
      icdCode: 'A01.0', confidenceLevel: 'high', sourceId: 'src-moh-sd',
      isActive: true, contentStatus: 'published',
      symptoms: [
        { symptomId: 'sym-fever', importance: 'important' },
        { symptomId: 'sym-abdominal-pain', importance: 'common' },
        { symptomId: 'sym-headache', importance: 'common' }
      ],
      redFlags: [
        { text: 'Intestinal perforation', severity: 'high' },
        { text: 'GI hemorrhage', severity: 'high' }
      ],
      historyQuestions: ['Fever progression: stepwise?', 'Constipation or diarrhea?', 'Abdominal pain location?', 'Recent travel?'],
      examinations: ['Temperature (stepwise rise)', 'Relative bradycardia', 'Rose spots on abdomen', 'Hepatosplenomegaly'],
      differentials: [
        { name: 'Malaria', feature: 'Cyclical fever, positive blood film' },
        { name: 'Dengue', feature: 'Thrombocytopenia, retro-orbital pain' }
      ],
      tests: [
        { name: 'Widal test (≥1:160)', type: 'initial' },
        { name: 'Blood culture', type: 'confirmatory' },
        { name: 'CBC (leukopenia)', type: 'initial' }
      ],
      drugs: [
        { name: 'Cefixime', type: 'first_line', dosage: '200mg BID', duration: '7-14 days' },
        { name: 'Ceftriaxone IV', type: 'first_line', dosage: '2g OD', duration: '7-14 days' },
        { name: 'Azithromycin', type: 'alternative', dosage: '500mg OD', duration: '7 days' }
      ],
      complications: [
        { text: 'Intestinal perforation (1-2%)', severity: 'high' },
        { text: 'GI hemorrhage', severity: 'medium' }
      ],
      protocol: {
        name: 'Typhoid Treatment Protocol', version: '1.0',
        steps: '1. Confirm with Widal/blood culture\n2. Start Cefixime or Ceftriaxone\n3. IV fluids, antipyretics\n4. Monitor for perforation',
        warnings: 'Avoid fluoroquinolones in pregnancy'
      }
    },
    {
      id: 'dis-hypertension', name: 'Hypertension', scientificName: 'Essential Hypertension',
      departmentId: 'dept-cardiology',
      shortDescription: 'Chronic elevation of blood pressure',
      definition: 'Persistent BP ≥ 140/90 mmHg on 3 separate occasions',
      riskFactors: 'Obesity, salt intake, smoking, diabetes, family history, stress',
      icdCode: 'I10', confidenceLevel: 'high', sourceId: 'src-who',
      isActive: true, contentStatus: 'published',
      symptoms: [{ symptomId: 'sym-headache', importance: 'common' }],
      redFlags: [
        { text: 'BP > 180/120 with organ damage', severity: 'high' },
        { text: 'Severe headache with blurred vision', severity: 'high' }
      ],
      historyQuestions: ['BP readings over time?', 'Symptoms: headache, dizziness?', 'Salt intake, lifestyle?', 'Family history?'],
      examinations: ['BP both arms', 'Heart: S4, apex', 'Fundoscopy (AV nicking)', 'Peripheral pulses'],
      differentials: [
        { name: 'Secondary hypertension', feature: 'Young age, hypokalemia' },
        { name: 'Pheochromocytoma', feature: 'Paroxysmal BP, headache, sweating' }
      ],
      tests: [
        { name: 'BP measurement (3 visits)', type: 'confirmatory' },
        { name: 'EKG (LVH)', type: 'initial' },
        { name: 'Urinalysis', type: 'initial' },
        { name: 'BUN, creatinine', type: 'initial' },
        { name: 'Lipid profile', type: 'initial' }
      ],
      drugs: [
        { name: 'Amlodipine', type: 'first_line', dosage: '5mg OD', duration: 'lifelong' },
        { name: 'Lisinopril', type: 'first_line', dosage: '10mg OD', duration: 'lifelong' },
        { name: 'Hydrochlorothiazide', type: 'first_line', dosage: '12.5-25mg OD', duration: 'lifelong' }
      ],
      complications: [
        { text: 'Stroke', severity: 'high' },
        { text: 'Myocardial infarction', severity: 'high' },
        { text: 'Chronic kidney disease', severity: 'medium' }
      ],
      protocol: {
        name: 'Hypertension Management Protocol', version: '1.0',
        steps: '1. Confirm diagnosis (3 readings)\n2. Lifestyle: salt, weight, exercise\n3. Stage 1: Amlodipine or ACEi\n4. Stage 2: dual therapy\n5. Follow-up every 3-6 months',
        warnings: 'Avoid ACE inhibitors in pregnancy'
      }
    },
    {
      id: 'dis-pneumonia', name: 'Pneumonia', scientificName: 'Community-Acquired Pneumonia',
      departmentId: 'dept-pulmonology',
      shortDescription: 'Lung infection',
      definition: 'Infection of lung parenchyma by bacteria, viruses, or fungi',
      riskFactors: 'Smoking, COPD, immunosuppression, age extremes',
      icdCode: 'J18', confidenceLevel: 'high', sourceId: 'src-who',
      isActive: true, contentStatus: 'published',
      symptoms: [
        { symptomId: 'sym-fever', importance: 'important' },
        { symptomId: 'sym-dyspnea', importance: 'important' },
        { symptomId: 'sym-chest-pain', importance: 'common' }
      ],
      redFlags: [
        { text: 'SpO2 < 92%', severity: 'high' },
        { text: 'RR > 30, confusion', severity: 'high' }
      ],
      historyQuestions: ['Cough: productive? Sputum color?', 'Fever pattern?', 'Pleuritic chest pain?', 'Comorbidities?'],
      examinations: ['Vital signs, SpO2', 'Chest: crackles, consolidation', 'Percussion: dullness', 'CURB-65 score'],
      differentials: [
        { name: 'Tuberculosis', feature: 'Chronic, weight loss, hemoptysis' },
        { name: 'PE', feature: 'Pleuritic pain, dyspnea, hypoxia' }
      ],
      tests: [
        { name: 'Chest X-ray', type: 'confirmatory' },
        { name: 'CBC (WBC)', type: 'initial' },
        { name: 'SpO2', type: 'initial' },
        { name: 'CRP', type: 'initial' },
        { name: 'Sputum culture', type: 'confirmatory' }
      ],
      drugs: [
        { name: 'Amoxicillin', type: 'first_line', dosage: '500mg TID', duration: '5-7 days' },
        { name: 'Doxycycline', type: 'alternative', dosage: '100mg BID', duration: '5-7 days' },
        { name: 'Azithromycin', type: 'alternative', dosage: '500mg OD', duration: '3 days' },
        { name: 'Ceftriaxone IV (severe)', type: 'first_line', dosage: '1-2g', duration: '7-10 days' }
      ],
      complications: [
        { text: 'Pleural effusion', severity: 'medium' },
        { text: 'Empyema', severity: 'high' },
        { text: 'Sepsis', severity: 'high' }
      ],
      protocol: {
        name: 'CAP Treatment Protocol', version: '1.0',
        steps: '1. Assess severity (CURB-65)\n2. Chest X-ray\n3. Outpatient: Amoxicillin or Doxycycline\n4. Inpatient: Ceftriaxone + Azithromycin\n5. Monitor SpO2, follow-up CXR',
        warnings: 'Avoid doxycycline in pregnancy'
      }
    },
    {
      id: 'dis-migraine', name: 'Migraine', scientificName: 'Migraine headache',
      departmentId: 'dept-neurology',
      shortDescription: 'Recurrent severe headaches',
      definition: 'Recurrent primary headache disorder with specific features',
      riskFactors: 'Female, family history, stress, certain foods',
      icdCode: 'G43', confidenceLevel: 'high', sourceId: 'src-who',
      isActive: true, contentStatus: 'published',
      symptoms: [{ symptomId: 'sym-headache', importance: 'important' }],
      redFlags: [
        { text: 'Sudden severe headache (thunderclap)', severity: 'high' },
        { text: 'Headache with focal deficit', severity: 'high' }
      ],
      historyQuestions: ['Quality: throbbing?', 'Duration: 4-72h?', 'Aura: visual, sensory?', 'Triggers: light, sound, food?'],
      examinations: ['Neurological exam (normal)', 'Fundoscopy', 'Vital signs'],
      differentials: [
        { name: 'Tension headache', feature: 'Bilateral, pressure, no nausea' },
        { name: 'Cluster headache', feature: 'Unilateral, lacrimation, 15-180 min' },
        { name: 'SAH', feature: 'Thunderclap, neck stiffness' }
      ],
      tests: [
        { name: 'Clinical diagnosis', type: 'confirmatory' },
        { name: 'CT brain (red flags)', type: 'severity' }
      ],
      drugs: [
        { name: 'Sumatriptan', type: 'first_line', dosage: '50-100mg', duration: 'as needed' },
        { name: 'Ibuprofen', type: 'first_line', dosage: '400-600mg', duration: 'as needed' },
        { name: 'Propranolol', type: 'adjunct', dosage: '40mg BID', duration: 'prophylaxis' }
      ],
      complications: [
        { text: 'Status migrainosus', severity: 'medium' },
        { text: 'Medication overuse headache', severity: 'medium' }
      ],
      protocol: {
        name: 'Migraine Treatment Protocol', version: '1.0',
        steps: '1. Identify triggers\n2. Acute: Triptan + NSAID\n3. Severe: antiemetic\n4. Prophylaxis if >4/month',
        warnings: 'Avoid triptans in coronary disease'
      }
    }
  ];

  // Drugs
  data.drugs = [
    { id: 'drug-aspirin', genericName: 'Aspirin', brandNames: 'Aspegic, Aspro', category: 'Antiplatelet, NSAID', dosage: '75-300mg', route: 'PO', frequency: 'OD', indication: 'ACS, stroke prevention', contraindications: 'Active bleeding, allergy', warnings: 'GI bleed risk', sideEffects: 'GI upset, tinnitus', interactions: 'Warfarin, other NSAIDs', alternatives: 'Clopidogrel', pediatricUse: 'Avoid (Reye syndrome)', pregnancy: 'Avoid 3rd trimester', renal: 'Cautious', hepatic: 'Cautious', approximateCost: 30, isActive: true, contentStatus: 'published' },
    { id: 'drug-amoxicillin', genericName: 'Amoxicillin', brandNames: 'Amoxil', category: 'Antibiotic (penicillin)', dosage: '500mg', route: 'PO', frequency: 'TID', indication: 'Pneumonia, otitis, UTI', contraindications: 'Penicillin allergy', warnings: 'Adjust renal dose', sideEffects: 'Rash, diarrhea', interactions: 'Allopurinol, warfarin', alternatives: 'Azithromycin, Cephalexin', pediatricUse: '30mg/kg/day', pregnancy: 'Safe', renal: 'Adjust', hepatic: 'Safe', approximateCost: 150, isActive: true, contentStatus: 'published' },
    { id: 'drug-metformin', genericName: 'Metformin', brandNames: 'Glucophage', category: 'Antidiabetic', dosage: '500-1000mg', route: 'PO', frequency: 'BID', indication: 'Type 2 diabetes', contraindications: 'eGFR < 30, DKA', warnings: 'Lactic acidosis risk', sideEffects: 'GI upset, B12 deficiency', interactions: 'Contrast media (hold 48h)', alternatives: 'Gliclazide, Sitagliptin', pediatricUse: '>10 years', pregnancy: 'Avoid (use insulin)', renal: 'Stop if eGFR < 30', hepatic: 'Avoid in severe', approximateCost: 200, isActive: true, contentStatus: 'published' },
    { id: 'drug-amlodipine', genericName: 'Amlodipine', brandNames: 'Norvasc', category: 'Calcium channel blocker', dosage: '5-10mg', route: 'PO', frequency: 'OD', indication: 'Hypertension, angina', contraindications: 'Cardiogenic shock, severe AS', warnings: 'Ankle edema', sideEffects: 'Edema, headache, flushing', interactions: 'Simvastatin (cap), grapefruit', alternatives: 'Nifedipine, Lisinopril', pediatricUse: '6+ years', pregnancy: 'Avoid', renal: 'Safe', hepatic: 'Cautious', approximateCost: 100, isActive: true, contentStatus: 'published' },
    { id: 'drug-artemether-lumefantrine', genericName: 'Artemether + Lumefantrine', brandNames: 'Coartem', category: 'Antimalarial', dosage: '4 tabs', route: 'PO', frequency: 'BID', indication: 'Uncomplicated falciparum malaria', contraindications: 'Severe malaria (use Artesunate IV)', warnings: 'QT prolongation', sideEffects: 'Headache, dizziness', interactions: 'Grapefruit, CYP3A4 inducers', alternatives: 'Artesunate, DHA-piperaquine', pediatricUse: 'Weight-based', pregnancy: '1st trimester: avoid if alt available', renal: 'Safe', hepatic: 'Cautious', approximateCost: 300, isActive: true, contentStatus: 'published' },
    { id: 'drug-cefixime', genericName: 'Cefixime', brandNames: 'Suprax', category: 'Cephalosporin antibiotic', dosage: '200mg', route: 'PO', frequency: 'BID', indication: 'Typhoid, UTI, pneumonia', contraindications: 'Cephalosporin allergy', warnings: 'Adjust renal dose', sideEffects: 'Diarrhea, rash', interactions: 'Warfarin', alternatives: 'Ceftriaxone, Azithromycin', pediatricUse: '8mg/kg/day', pregnancy: 'Safe', renal: 'Adjust', hepatic: 'Safe', approximateCost: 250, isActive: true, contentStatus: 'published' },
    { id: 'drug-paracetamol', genericName: 'Paracetamol', brandNames: 'Panadol, Tylenol', category: 'Analgesic, antipyretic', dosage: '500-1000mg', route: 'PO', frequency: 'Q6H', indication: 'Pain, fever', contraindications: 'Severe hepatic disease', warnings: 'Hepatotoxicity in overdose', sideEffects: 'Rare (rash)', interactions: 'Warfarin (high doses)', alternatives: 'Ibuprofen', pediatricUse: '10-15mg/kg', pregnancy: 'Safe', renal: 'Safe', hepatic: 'Avoid in severe', approximateCost: 30, isActive: true, contentStatus: 'published' }
  ];

  // Tests
  data.tests = [
    { id: 'test-cbc', name: 'Complete Blood Count (CBC)', shortName: 'CBC', departmentId: 'dept-internal', purpose: 'Anemia, infection, leukemia', description: 'Hb, WBC, platelets', normalRange: 'Hb: 12-17 g/dL, WBC: 4-11 x10^9/L, Platelets: 150-450 x10^9/L', criticalValues: 'Hb < 7, WBC > 30 or < 2, Plt < 20', abnormalFindings: 'Anemia: Hb < 12. Leukocytosis: bacterial infection. Leukopenia: viral.', whenToRequest: 'Suspected anemia, infection, routine checkup', whenToRepeat: 'As clinically indicated', whenUrgent: 'Hb < 7, Plt < 20', isActive: true, contentStatus: 'published' },
    { id: 'test-ekg', name: 'Electrocardiogram (EKG)', shortName: 'EKG', departmentId: 'dept-cardiology', purpose: 'Cardiac rhythm, ischemia', description: '12-lead EKG', normalRange: 'Normal sinus rhythm 60-100 bpm', criticalValues: 'VT, VF, complete heart block, STEMI', abnormalFindings: 'ST elevation: MI. ST depression: ischemia. Q waves: old infarct.', whenToRequest: 'Chest pain, palpitations, syncope', whenToRepeat: 'Chest pain recurrence', whenUrgent: 'Chest pain with hemodynamic instability', isActive: true, contentStatus: 'published' },
    { id: 'test-troponin', name: 'Troponin I/T', shortName: 'Trop', departmentId: 'dept-cardiology', purpose: 'Myocardial injury', description: 'Cardiac biomarker', normalRange: '< 0.04 ng/mL', criticalValues: '> 1.0 ng/mL', abnormalFindings: 'Elevated: myocardial injury/infarction', whenToRequest: 'Suspected ACS', whenToRepeat: 'At 3 and 6 hours if initial negative', whenUrgent: 'Chest pain within 24h', isActive: true, contentStatus: 'published' },
    { id: 'test-blood-smear-malaria', name: 'Blood Film for Malaria', shortName: 'BF Malaria', departmentId: 'dept-infectious', purpose: 'Diagnose malaria and identify species', description: 'Thick and thin smear', normalRange: 'Negative', criticalValues: 'Parasitemia > 5%', abnormalFindings: 'Positive: ring forms, trophozoites, gametocytes', whenToRequest: 'Any fever in endemic area', whenToRepeat: 'Every 12h if initial negative', whenUrgent: 'Suspicion of severe malaria', isActive: true, contentStatus: 'published' },
    { id: 'test-widal', name: 'Widal Test', shortName: 'Widal', departmentId: 'dept-infectious', purpose: 'Diagnose typhoid fever', description: 'Serology for Salmonella typhi', normalRange: '< 1:80', criticalValues: 'N/A', abnormalFindings: '≥ 1:160 supports typhoid', whenToRequest: 'Fever > 7 days with typhoid symptoms', whenToRepeat: 'Repeat in 5-7 days (4-fold rise)', whenUrgent: 'N/A', isActive: true, contentStatus: 'published' },
    { id: 'test-cxr', name: 'Chest X-ray', shortName: 'CXR', departmentId: 'dept-pulmonology', purpose: 'Lung pathology', description: 'PA chest radiograph', normalRange: 'Clear lung fields', criticalValues: 'Tension pneumothorax', abnormalFindings: 'Infiltrates: pneumonia. Effusion: blunting. Mass: tumor.', whenToRequest: 'Suspected pneumonia, TB, effusion', whenToRepeat: 'After treatment', whenUrgent: 'Suspected tension pneumothorax', isActive: true, contentStatus: 'published' }
  ];

  DB.save(data);
  console.log('Seeded medical data');
}
