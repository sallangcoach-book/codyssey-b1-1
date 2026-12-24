'use strict';

const config = PORTFOLIO_CONFIG;
const state = {
  theme: 'light',
  menuOpen: false,
  projects: [],
  language: '전체',
  formErrors: {}
};

// config.js를 먼저 읽은 뒤 페이지에 개인 정보를 표시합니다.
function renderProfile() {
  document.querySelector('#footer-name').textContent = config.name;
  document.querySelector('#year').textContent = new Date().getFullYear();
  document.querySelector('#github-account').textContent =
    `GitHub: @${config.githubUsername} · 공개 저장소`;
  document.querySelector('#footer-github').href =
    `https://github.com/${encodeURIComponent(config.githubUsername)}`;

  const emailLink = document.querySelector('#contact-email');
  emailLink.textContent = config.email;
  emailLink.href = `mailto:${config.email}`;
}

// 1. 저장한 테마가 없으면 기기의 색상 설정을 따릅니다.
function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem('portfolio-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
  } catch {
    return 'light';
  }

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
}

function renderTheme() {
  const isDark = state.theme === 'dark';
  const button = document.querySelector('#theme-toggle');

  document.documentElement.dataset.theme = state.theme;
  button.setAttribute('aria-pressed', String(isDark));
  button.querySelector('.theme-icon').textContent = isDark ? '☀' : '☾';
  button.querySelector('.theme-text').textContent = isDark ? 'Light' : 'Dark';
}

function initTheme() {
  state.theme = getInitialTheme();
  renderTheme();

  document.querySelector('#theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    renderTheme();

    try {
      localStorage.setItem('portfolio-theme', state.theme);
    } catch {
      // 저장이 차단된 브라우저에서는 현재 화면에만 적용합니다.
    }
  });
}

// 2. 모바일 메뉴와 스크롤 버튼
function setMenuOpen(isOpen) {
  state.menuOpen = isOpen;
  const button = document.querySelector('#menu-toggle');
  document.querySelector('#nav-links').classList.toggle('active', isOpen);
  button.classList.toggle('active', isOpen);
  button.setAttribute('aria-expanded', String(isOpen));
  button.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
}

function initNavigation() {
  document.querySelector('#menu-toggle').addEventListener('click', () => {
    setMenuOpen(!state.menuOpen);
  });

  document.querySelectorAll('#nav-links a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setMenuOpen(false);
    }
  });

  const header = document.querySelector('#site-header');
  const backTop = document.querySelector('#back-top');

  function updateScrollButtons() {
    header.classList.toggle('scrolled', window.scrollY >= 60);
    backTop.classList.toggle('visible', window.scrollY >= 300);
  }

  updateScrollButtons();
  window.addEventListener('scroll', updateScrollButtons, { passive: true });
  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// 3. 화면에 처음 들어온 요소만 애니메이션으로 표시합니다.
function initReveal() {
  const targets = document.querySelectorAll('.reveal');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduceMotion) {
    targets.forEach((element) => element.classList.add('shown'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('shown');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.2 });

  targets.forEach((element) => observer.observe(element));
}

// 4. GitHub에서 공개 저장소 가져오기
async function fetchProjects() {
  const username = config.githubUsername.trim();
  const usernamePattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;
  if (!usernamePattern.test(username)) {
    throw new Error('js/config.js의 GitHub 아이디를 확인해 주세요.');
  }

  const url = `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`;
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json' }
  });

  if (response.status === 403 || response.status === 429) {
    throw new Error('GitHub API 호출 제한 또는 접근 제한입니다. 잠시 후 다시 시도해 주세요.');
  }
  if (response.status === 404) {
    throw new Error('GitHub 사용자를 찾을 수 없습니다. 아이디를 확인해 주세요.');
  }
  if (!response.ok) {
    throw new Error(`GitHub API 응답 오류: HTTP ${response.status}`);
  }

  let repositories = await response.json();
  if (!Array.isArray(repositories)) {
    throw new Error('예상하지 못한 API 데이터 형식입니다.');
  }

  if (config.excludeForks) {
    repositories = repositories.filter((repo) => !repo.fork);
  }
  return repositories.slice(0, config.maxProjects);
}

function getProjectLanguage(project) {
  return project.language || '기타';
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.href;
    }
  } catch {
    // 주소를 해석할 수 없으면 외부 사이트로 이동하지 않습니다.
  }
  return '#';
}

// HTML의 카드 구조를 복사하고 GitHub에서 받은 값은 텍스트로 넣습니다.
function createProjectCard(project) {
  const template = document.querySelector('#project-template');
  const card = template.content.cloneNode(true);

  card.querySelector('.repo-language').textContent = getProjectLanguage(project);
  card.querySelector('h3').textContent = project.name;
  card.querySelector('p').textContent = project.description || '저장소 설명이 등록되지 않았습니다.';
  card.querySelector('.repo-stars').textContent = `★ ${Number(project.stargazers_count) || 0}`;
  card.querySelector('time').textContent = project.updated_at?.slice(0, 10) || '';

  const link = card.querySelector('a');
  link.href = safeUrl(project.html_url);
  link.setAttribute('aria-label', `${project.name} 저장소 새 탭에서 열기`);
  return card;
}

function renderProjects() {
  let projects = state.projects;
  if (state.language !== '전체') {
    projects = projects.filter((project) => getProjectLanguage(project) === state.language);
  }

  const status = document.querySelector('#projects-status');
  status.textContent = projects.length === 0 ? '표시할 프로젝트가 없습니다.' : '';
  const cards = projects.map(createProjectCard);
  document.querySelector('#projects-grid').replaceChildren(...cards);
}

function selectLanguage(language) {
  state.language = language;
  const buttons = document.querySelectorAll('#project-filters button');
  for (const button of buttons) {
    const selected = button.textContent === language;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  renderProjects();
}

function renderFilters() {
  const filters = document.querySelector('#project-filters');
  // Set을 사용하면 같은 언어가 여러 번 나와도 버튼은 하나만 생깁니다.
  const languages = new Set(['전체', ...state.projects.map(getProjectLanguage)]);

  for (const language of languages) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.textContent = language;
    button.addEventListener('click', () => selectLanguage(language));
    filters.append(button);
  }
}

async function loadProjects() {
  const status = document.querySelector('#projects-status');
  document.querySelector('#project-filters').replaceChildren();
  document.querySelector('#projects-grid').replaceChildren();
  status.innerHTML = `
    <span class="spinner" aria-hidden="true"></span>
    <span>GitHub 프로젝트를 불러오는 중...</span>
  `;

  try {
    state.projects = await fetchProjects();
    renderFilters();
    selectLanguage('전체');
  } catch (error) {
    status.innerHTML = `
      <div>
        <strong>프로젝트를 불러올 수 없습니다.</strong>
        <p></p>
        <button id="retry-projects" class="button secondary" type="button">다시 시도</button>
      </div>
    `;
    status.querySelector('p').textContent = error.message || '네트워크 상태를 확인해 주세요.';
    status.querySelector('#retry-projects').addEventListener('click', loadProjects);
  }
}

// 5. 연락 폼은 입력값만 검사하고 이메일을 보내지 않습니다.
function getFieldError(field) {
  const value = field.value.trim();

  if (field.name === 'name') {
    if (!value) return '이름을 입력해 주세요.';
    if (value.length < 2) return '이름은 2자 이상 입력해 주세요.';
  }

  if (field.name === 'email') {
    if (!value) return '이메일을 입력해 주세요.';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(value)) return '올바른 이메일 형식을 입력해 주세요.';
  }

  if (field.name === 'message') {
    if (!value) return '메시지를 입력해 주세요.';
    if (value.length < 10) return '메시지는 10자 이상 입력해 주세요.';
  }

  return '';
}

function validateField(field) {
  const error = getFieldError(field);
  state.formErrors[field.name] = error;
  document.getElementById(`${field.name}-error`).textContent = error;
  field.classList.toggle('invalid', Boolean(error));
  field.setAttribute('aria-invalid', String(Boolean(error)));
}

function initForm() {
  const form = document.querySelector('#contact-form');
  const fields = Array.from(form.querySelectorAll('input, textarea'));
  const status = document.querySelector('#form-status');

  for (const field of fields) {
    field.addEventListener('input', () => {
      validateField(field);
      status.textContent = '';
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    fields.forEach(validateField);

    const firstInvalid = fields.find((field) => state.formErrors[field.name]);
    if (firstInvalid) {
      status.textContent = '입력 항목을 확인해 주세요.';
      status.className = 'form-status error';
      firstInvalid.focus();
      return;
    }

    status.textContent = '입력 검증을 통과했습니다! 이 데모에서는 실제 메시지가 전송되지 않습니다.';
    status.className = 'form-status success';
    form.reset();
    state.formErrors = {};
  });
}

// 페이지 시작 시 실행할 기능을 한곳에 모았습니다.
function init() {
  renderProfile();
  initTheme();
  initNavigation();
  initReveal();
  initForm();
  loadProjects();
}

init();
