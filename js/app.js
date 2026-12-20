"use strict";
// 학습 핵심: 사용자 이벤트 -> 상태 변경 -> DOM 렌더링
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const state = {
  theme: 'light', menuOpen: false,
  projects: { status: 'idle', items: [], error: '' },
  language: '전체', formErrors: {}
};
const config = PORTFOLIO_CONFIG;
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const safeUrl = (url) => { try { const parsed = new URL(url); return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : '#'; } catch { return '#'; } };

function renderTheme() {
  document.documentElement.dataset.theme = state.theme;
  const toggle = $('#theme-toggle');
  toggle.setAttribute('aria-pressed', String(state.theme === 'dark'));
  toggle.innerHTML = state.theme === 'dark' ? '☀ <span class="theme-text">Light</span>' : '☾ <span class="theme-text">Dark</span>';
}
function initTheme() {
  try { const saved = localStorage.getItem('portfolio-theme'); state.theme = saved === 'dark' || saved === 'light' ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
  catch { state.theme = 'light'; }
  renderTheme();
  $('#theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-theme', state.theme); } catch { /* 브라우저 저장 제한 시 현재 세션만 유지 */ }
    renderTheme();
  });
}
function renderMenu() {
  $('#nav-links').classList.toggle('active', state.menuOpen);
  $('#menu-toggle').classList.toggle('active', state.menuOpen);
  $('#menu-toggle').setAttribute('aria-expanded', String(state.menuOpen));
  $('#menu-toggle').setAttribute('aria-label', state.menuOpen ? '메뉴 닫기' : '메뉴 열기');
}
function initNavigation() {
  $('#menu-toggle').addEventListener('click', () => { state.menuOpen = !state.menuOpen; renderMenu(); });
  $$('#nav-links a').forEach((link) => link.addEventListener('click', () => { state.menuOpen = false; renderMenu(); }));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { state.menuOpen = false; renderMenu(); } });
  const onScroll = () => {
    $('#site-header').classList.toggle('scrolled', window.scrollY >= 60);
    $('#back-top').classList.toggle('visible', window.scrollY >= 300);
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('#back-top').addEventListener('click', () => window.scrollTo({top: 0, behavior: 'smooth'}));
}
function initReveal() {
  const targets = $$('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach((el) => el.classList.add('shown')); return;
  }
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('shown'); observer.unobserve(entry.target); }
  }), {threshold: 0.2});
  targets.forEach((el) => observer.observe(el));
}
function renderProjects() {
  const status = $('#projects-status'); const grid = $('#projects-grid');
  status.innerHTML = ''; grid.innerHTML = '';
  if (state.projects.status === 'loading') { status.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>GitHub 프로젝트를 불러오는 중...</span>'; return; }
  if (state.projects.status === 'error') {
    status.innerHTML = `<div><strong>프로젝트를 불러올 수 없습니다.</strong><p>${escapeHTML(state.projects.error)}</p><button id="retry-projects" class="button secondary" type="button">다시 시도</button></div>`;
    $('#retry-projects').addEventListener('click', loadProjects); return;
  }
  if (state.projects.status !== 'success') return;
  const filtered = state.language === '전체' ? state.projects.items : state.projects.items.filter(({language}) => (language || '기타') === state.language);
  if (!filtered.length) { status.textContent = '표시할 프로젝트가 없습니다.'; return; }
  // map: 배열의 각 저장소를 카드 HTML로 바꾸고 join으로 연결합니다.
  grid.innerHTML = filtered.map(({name, description, html_url, language, stargazers_count, updated_at}) => `
    <article class="project-card"><div class="project-top"><span class="repo-icon" aria-hidden="true">⌘</span><span class="repo-language">${escapeHTML(language || '기타')}</span></div>
    <h3>${escapeHTML(name)}</h3><p>${escapeHTML(description || '저장소 설명이 등록되지 않았습니다.')}</p>
    <div class="project-meta"><span>★ ${Number(stargazers_count) || 0}</span><span>업데이트 ${escapeHTML((updated_at || '').slice(0,10))}</span></div>
    <a href="${safeUrl(html_url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(name)} 저장소 새 탭에서 열기">GitHub에서 보기 ↗</a></article>`).join('');
}
function renderFilters() {
  const languages = ['전체', ...new Set(state.projects.items.map(({language}) => language || '기타'))];
  const filters = $('#project-filters'); filters.innerHTML = '';
  languages.forEach((language) => {
    const button = document.createElement('button'); button.type = 'button';
    button.className = 'filter-button' + (state.language === language ? ' selected' : '');
    button.textContent = language; button.setAttribute('aria-pressed', String(state.language === language));
    button.addEventListener('click', () => { state.language = language; renderFilters(); renderProjects(); });
    filters.appendChild(button);
  });
}
async function loadProjects() {
  state.projects = {status:'loading', items:[], error:''}; renderProjects();
  try {
    const username = config.githubUsername.trim();
    if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) throw new Error('js/config.js의 GitHub 아이디를 확인해 주세요.');
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`, {headers:{Accept:'application/vnd.github+json'}});
    if (!response.ok) {
      if (response.status === 403 || response.status === 429) throw new Error('GitHub API 호출 제한 또는 접근 제한입니다. 잠시 후 다시 시도해 주세요.');
      if (response.status === 404) throw new Error('GitHub 사용자를 찾을 수 없습니다. 아이디를 확인해 주세요.');
      throw new Error(`GitHub API 응답 오류: HTTP ${response.status}`);
    }
    const repos = await response.json();
    if (!Array.isArray(repos)) throw new Error('예상하지 못한 API 데이터 형식입니다.');
    state.projects = {status:'success', items:repos.filter((repo) => !config.excludeForks || !repo.fork).slice(0, config.maxProjects), error:''};
    state.language = '전체'; renderFilters(); renderProjects();
  } catch (error) {
    state.projects = {status:'error', items:[], error:error.message || '네트워크 상태를 확인해 주세요.'};
    $('#project-filters').innerHTML = ''; renderProjects();
  }
}
const validators = {
  name: (value) => !value.trim() ? '이름을 입력해 주세요.' : value.trim().length < 2 ? '이름은 2자 이상 입력해 주세요.' : '',
  email: (value) => !value.trim() ? '이메일을 입력해 주세요.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '올바른 이메일 형식을 입력해 주세요.' : '',
  message: (value) => !value.trim() ? '메시지를 입력해 주세요.' : value.trim().length < 10 ? '메시지는 10자 이상 입력해 주세요.' : ''
};
function validateField(field) {
  const error = validators[field.name](field.value);
  state.formErrors[field.name] = error;
  const errorId = field.name === 'email' ? 'email-error' : `${field.name}-error`;
  $(`#${errorId}`).textContent = error;
  field.classList.toggle('invalid', Boolean(error));
  field.setAttribute('aria-invalid', String(Boolean(error)));
  return !error;
}
function initForm() {
  const form = $('#contact-form');
  $$('input, textarea').forEach((field) => field.addEventListener('input', () => {
    validateField(field); $('#form-status').textContent = '';
  }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = [...form.querySelectorAll('input, textarea')];
    const valid = fields.map(validateField).every(Boolean);
    const message = $('#form-status');
    if (!valid) { message.textContent = '입력 항목을 확인해 주세요.'; message.className = 'form-status error'; fields.find((field) => state.formErrors[field.name])?.focus(); return; }
    message.textContent = '입력 검증을 통과했습니다! 이 데모에서는 실제 메시지가 전송되지 않습니다.';
    message.className = 'form-status success'; form.reset();
    fields.forEach((field) => { field.classList.remove('invalid'); field.setAttribute('aria-invalid','false'); });
    state.formErrors = {};
  });
}
function initTyping() {
  const element = $('#typing-text');

  // HTML 요소가 없으면 실행하지 않음
  if (!element) return;

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const phrase = '제품 규제 · 학습 · 웹 개발';
  let index = 0;

  element.textContent = '';

  const timer = setInterval(() => {
    element.textContent = phrase.slice(0, ++index);

    if (index >= phrase.length) {
      clearInterval(timer);
    }
  }, 95);
}
function init() {
  $('#footer-name').textContent = config.name;
  $('#year').textContent = new Date().getFullYear();
  $('#github-account').textContent = `GitHub: @${config.githubUsername} · 공개 저장소`;
  $('#footer-github').href = `https://github.com/${encodeURIComponent(config.githubUsername)}`;
  $('#contact-email').textContent = config.email;
  $('#contact-email').href = `mailto:${config.email}`;
  initTheme(); initNavigation(); initReveal(); initForm(); initTyping(); loadProjects();
}
init();
