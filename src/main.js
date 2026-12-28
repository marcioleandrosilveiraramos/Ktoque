import { createClient } from '@supabase/supabase-js';
import './style.css';

const SUPABASE_URL = 'https://lvqwczqhcgphudjexhfv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tWNNsH7F3mGagsI6tJYadA_z-0noR1v';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const root = document.querySelector('#root');
let session = null;
let profile = null;

function normalizeUsername(value) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function renderLogin(error = '') {
  root.innerHTML = `
    <main class="login-wrap"><section class="login-card">
      <span class="brand-mark"><svg viewBox="0 0 120 132" role="img" aria-label="Escudo KTOQUE" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".42" stop-color="#8b8b8b"/><stop offset=".7" stop-color="#f4f4f4"/><stop offset="1" stop-color="#555"/></linearGradient><linearGradient id="edge"><stop stop-color="#eeeeee"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#666666"/></linearGradient></defs><path d="M60 4 108 20 103 77 60 126 17 77 12 20Z" fill="#090909" stroke="url(#edge)" stroke-width="5"/><path d="M60 10 101 24 96 75 60 116 24 75 19 24Z" fill="url(#steel)" stroke="#222" stroke-width="3"/><path d="M60 16 94 28 90 70 60 105 30 70 26 28Z" fill="#111" stroke="#eee" stroke-width="2"/><path d="M60 19 66 32 80 32 69 41 73 55 60 47 47 55 51 41 40 32 54 32Z" fill="#111" stroke="#aaa" stroke-width="1"/><path d="M43 48 60 56 78 43 84 51 62 72 51 66 38 84 29 77Z" fill="#eee" stroke="#111" stroke-width="3"/><path d="M46 63 61 75 74 65 80 73 61 91 38 76Z" fill="#ddd" stroke="#111" stroke-width="3"/><circle cx="77" cy="47" r="9" fill="#111" stroke="#aaa" stroke-width="2"/><circle cx="60" cy="91" r="13" fill="#eee" stroke="#111" stroke-width="2"/><path d="m60 84 5 4-2 6h-6l-2-6Zm-8 2 4-3m13 3-4-3m-15 13 5-3m10 0 5 3" fill="none" stroke="#111" stroke-width="2"/></svg></span><p class="eyebrow">ESCOLINHA DE FUTEBOL</p><h1>KTOQUE</h1>
      <p class="muted">Entre para acessar o aplicativo da escolinha.</p>
      <form id="login-form">
        <label for="username">NOME DE USUÁRIO</label><input id="username" autocomplete="username" placeholder="Digite seu usuário" required>
        <label for="password">SENHA</label><input id="password" type="password" autocomplete="current-password" placeholder="Digite sua senha" required>
        <button type="submit">Entrar no aplicativo</button>
        <p class="error" role="alert">${error}</p>
      </form>
      <button class="text-button" id="forgot">Esqueci minha senha</button>
      <p class="footnote">Acesso restrito a usuários cadastrados pela administração da escolinha.</p>
    </section></main>`;
  document.querySelector('#login-form').addEventListener('submit', login);
  document.querySelector('#forgot').addEventListener('click', () => {
    document.querySelector('.error').textContent = 'Para recuperar o acesso, solicite uma redefinição de senha à administração da escolinha.';
  });
}
async function login(event) {
  event.preventDefault();
  const button = event.submitter;
  const username = normalizeUsername(document.querySelector('#username').value);
  const password = document.querySelector('#password').value;
  button.disabled = true; button.textContent = 'Entrando...';
  const { data, error } = await supabase.functions.invoke('username-login', { body: { username, password } });
  if (error || !data?.session) {
    renderLogin(data?.error || 'Não foi possível entrar. Confira os dados e tente novamente.');
    return;
  }
  const { error: sessionError } = await supabase.auth.setSession({
    access_token: data.session.access_token, refresh_token: data.session.refresh_token
  });
  if (sessionError) { renderLogin('Não foi possível iniciar sua sessão.'); return; }
  session = data.session;
  await loadProfile();
}
async function loadProfile() {
  const { data } = await supabase.from('profiles').select('full_name,username,role,must_change_password').eq('id', session.user.id).maybeSingle();
  profile = data || { full_name: session.user.email, role: 'responsavel', must_change_password: false };
  if (profile.must_change_password) return renderChangePassword();
  renderDashboard();
}
function renderChangePassword(error = '') {
  root.innerHTML = `<main class="login-wrap"><section class="login-card"><span class="brand-mark"><svg viewBox="0 0 120 132" role="img" aria-label="Escudo KTOQUE" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".42" stop-color="#8b8b8b"/><stop offset=".7" stop-color="#f4f4f4"/><stop offset="1" stop-color="#555"/></linearGradient><linearGradient id="edge"><stop stop-color="#eeeeee"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#666666"/></linearGradient></defs><path d="M60 4 108 20 103 77 60 126 17 77 12 20Z" fill="#090909" stroke="url(#edge)" stroke-width="5"/><path d="M60 10 101 24 96 75 60 116 24 75 19 24Z" fill="url(#steel)" stroke="#222" stroke-width="3"/><path d="M60 16 94 28 90 70 60 105 30 70 26 28Z" fill="#111" stroke="#eee" stroke-width="2"/><path d="M60 19 66 32 80 32 69 41 73 55 60 47 47 55 51 41 40 32 54 32Z" fill="#111" stroke="#aaa" stroke-width="1"/><path d="M43 48 60 56 78 43 84 51 62 72 51 66 38 84 29 77Z" fill="#eee" stroke="#111" stroke-width="3"/><path d="M46 63 61 75 74 65 80 73 61 91 38 76Z" fill="#ddd" stroke="#111" stroke-width="3"/><circle cx="77" cy="47" r="9" fill="#111" stroke="#aaa" stroke-width="2"/><circle cx="60" cy="91" r="13" fill="#eee" stroke="#111" stroke-width="2"/><path d="m60 84 5 4-2 6h-6l-2-6Zm-8 2 4-3m13 3-4-3m-15 13 5-3m10 0 5 3" fill="none" stroke="#111" stroke-width="2"/></svg></span><p class="eyebrow">PRIMEIRO ACESSO</p><h1>Crie sua senha</h1><p class="muted">Por segurança, altere a senha temporária para continuar.</p><form id="change-form"><label>NOVA SENHA</label><input id="newpass" type="password" minlength="8" required placeholder="Mínimo de 8 caracteres"><label>CONFIRME A NOVA SENHA</label><input id="confirm" type="password" minlength="8" required><button type="submit">Salvar nova senha</button><p class="error">${error}</p></form></section></main>`;
  document.querySelector('#change-form').addEventListener('submit', async e => {
    e.preventDefault();
    const a = document.querySelector('#newpass').value, b = document.querySelector('#confirm').value;
    if (a !== b) return renderChangePassword('As senhas não coincidem.');
    const { error } = await supabase.auth.updateUser({ password: a });
    if (error) return renderChangePassword(error.message);
    const { error: updateError } = await supabase.from('profiles').update({ must_change_password: false }).eq('id', session.user.id);
    if (updateError) return renderChangePassword('Senha alterada, mas não foi possível atualizar a confirmação. Entre novamente e contate a administração.');
    profile.must_change_password = false; renderDashboard();
  });
}
function renderDashboard() {
  const admin = profile.role === 'admin';
  root.innerHTML = `<div class="app-shell"><header><div class="brand-small"><span class="brand-small-mark"><svg viewBox="0 0 120 132" role="img" aria-label="Escudo KTOQUE" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".42" stop-color="#8b8b8b"/><stop offset=".7" stop-color="#f4f4f4"/><stop offset="1" stop-color="#555"/></linearGradient><linearGradient id="edge"><stop stop-color="#eeeeee"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#666666"/></linearGradient></defs><path d="M60 4 108 20 103 77 60 126 17 77 12 20Z" fill="#090909" stroke="url(#edge)" stroke-width="5"/><path d="M60 10 101 24 96 75 60 116 24 75 19 24Z" fill="url(#steel)" stroke="#222" stroke-width="3"/><path d="M60 16 94 28 90 70 60 105 30 70 26 28Z" fill="#111" stroke="#eee" stroke-width="2"/><path d="M60 19 66 32 80 32 69 41 73 55 60 47 47 55 51 41 40 32 54 32Z" fill="#111" stroke="#aaa" stroke-width="1"/><path d="M43 48 60 56 78 43 84 51 62 72 51 66 38 84 29 77Z" fill="#eee" stroke="#111" stroke-width="3"/><path d="M46 63 61 75 74 65 80 73 61 91 38 76Z" fill="#ddd" stroke="#111" stroke-width="3"/><circle cx="77" cy="47" r="9" fill="#111" stroke="#aaa" stroke-width="2"/><circle cx="60" cy="91" r="13" fill="#eee" stroke="#111" stroke-width="2"/><path d="m60 84 5 4-2 6h-6l-2-6Zm-8 2 4-3m13 3-4-3m-15 13 5-3m10 0 5 3" fill="none" stroke="#111" stroke-width="2"/></svg></span><strong>KTOQUE</strong></div><div class="user-area"><span>${profile.full_name || 'Usuário'}</span><button id="logout" class="outline">Sair</button></div></header><main class="dashboard"><p class="eyebrow">ESCOLINHA DE FUTEBOL</p><h1>Olá, ${(profile.full_name || 'usuário').split(' ')[0]}!</h1><p class="muted">Bem-vindo ao painel da KTOQUE.</p><section class="tiles">${(admin ? ['Atletas','Categorias','Turmas','Treinos','Frequência','Mensalidades','Avaliações','Usuários'] : ['Meus dados','Minha frequência','Mensalidades','Treinos']).map(x=>`<article class="tile"><span class="tile-icon">⚽</span><h2>${x}</h2><p>Área do aplicativo</p></article>`).join('')}</section><p class="notice">Os módulos serão liberados conforme a implantação de cada recurso.</p></main></div>`;
  document.querySelector('#logout').addEventListener('click', async()=>{await supabase.auth.signOut();session=null;profile=null;renderLogin();});
}
renderLogin();
