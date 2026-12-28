import { createClient } from '@supabase/supabase-js';
import './style.css';

const SUPABASE_URL = 'https://lvqwczqhcgphudjexhfv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tWNNsH7F3mGagsI6tJYadA_z-0noR1v';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const root = document.querySelector('#root');
let session = null;
let profile = null;
let currentModule = null;
let editingId = null;
let cache = {};

const modules = {
  athletes: { title:'Atletas', table:'athletes', fields:[
    {key:'full_name',label:'Nome completo',type:'text',required:true},
    {key:'birth_date',label:'Data de nascimento',type:'date'},
    {key:'emergency_contact',label:'Contato de emergência',type:'text'},
    {key:'medical_notes',label:'Observações importantes',type:'textarea'},
    {key:'active',label:'Cadastro ativo',type:'checkbox',default:true}
  ], columns:['full_name','birth_date','emergency_contact','active'] },
  categories: { title:'Categorias', table:'categories', fields:[
    {key:'name',label:'Nome da categoria',type:'text',required:true},
    {key:'min_age',label:'Idade mínima',type:'number'},
    {key:'max_age',label:'Idade máxima',type:'number'},
    {key:'description',label:'Descrição',type:'textarea'},
    {key:'active',label:'Ativa',type:'checkbox',default:true}
  ], columns:['name','min_age','max_age','active'] },
  groups: { title:'Turmas', table:'training_groups', fields:[
    {key:'name',label:'Nome da turma',type:'text',required:true},
    {key:'category_id',label:'Categoria',type:'select',source:'categories',display:'name'},
    {key:'coach_name',label:'Treinador',type:'text'},
    {key:'location',label:'Local',type:'text'},
    {key:'training_days',label:'Dias de treino (separados por vírgula)',type:'text',array:true},
    {key:'start_time',label:'Horário de início',type:'time'},
    {key:'end_time',label:'Horário de término',type:'time'},
    {key:'active',label:'Ativa',type:'checkbox',default:true}
  ], columns:['name','category_id','coach_name','training_days','start_time','active'] },
  enrollments: { title:'Matrículas', table:'enrollments', fields:[
    {key:'athlete_id',label:'Atleta',type:'select',source:'athletes',display:'full_name',required:true},
    {key:'group_id',label:'Turma',type:'select',source:'training_groups',display:'name',required:true},
    {key:'start_date',label:'Data de início',type:'date',required:true},
    {key:'end_date',label:'Data de encerramento',type:'date'},
    {key:'status',label:'Situação',type:'select',options:['ativa','pausada','encerrada'],required:true}
  ], columns:['athlete_id','group_id','start_date','end_date','status'] },
  sessions: { title:'Treinos', table:'training_sessions', fields:[
    {key:'group_id',label:'Turma',type:'select',source:'training_groups',display:'name',required:true},
    {key:'session_date',label:'Data',type:'date',required:true},
    {key:'start_time',label:'Início',type:'time'},
    {key:'end_time',label:'Término',type:'time'},
    {key:'subject',label:'Tema do treino',type:'text'},
    {key:'notes',label:'Observações',type:'textarea'}
  ], columns:['group_id','session_date','start_time','subject'] },
  attendance: { title:'Frequência', table:'attendance', fields:[
    {key:'session_id',label:'Treino / sessão',type:'select',source:'training_sessions',display:'session_date',required:true},
    {key:'athlete_id',label:'Atleta',type:'select',source:'athletes',display:'full_name',required:true},
    {key:'status',label:'Situação',type:'select',options:['presente','ausente','justificado'],required:true},
    {key:'notes',label:'Observações',type:'textarea'}
  ], columns:['athlete_id','session_id','status','notes'] },
  payments: { title:'Mensalidades', table:'payments', fields:[
    {key:'athlete_id',label:'Atleta',type:'select',source:'athletes',display:'full_name',required:true},
    {key:'reference_month',label:'Mês de referência',type:'date',required:true},
    {key:'amount',label:'Valor (R$)',type:'number',step:'0.01',required:true},
    {key:'due_date',label:'Vencimento',type:'date'},
    {key:'paid_at',label:'Data do pagamento',type:'datetime-local'},
    {key:'status',label:'Situação',type:'select',options:['pendente','pago','atrasado','isento'],required:true},
    {key:'payment_method',label:'Forma de pagamento',type:'text'},
    {key:'notes',label:'Observações',type:'textarea'}
  ], columns:['athlete_id','reference_month','amount','status','due_date'] },
  assessments: { title:'Avaliações', table:'assessments', fields:[
    {key:'athlete_id',label:'Atleta',type:'select',source:'athletes',display:'full_name',required:true},
    {key:'assessment_date',label:'Data da avaliação',type:'date',required:true},
    {key:'height_cm',label:'Altura (cm)',type:'number',step:'0.1'},
    {key:'weight_kg',label:'Peso (kg)',type:'number',step:'0.1'},
    {key:'technical_notes',label:'Observações técnicas',type:'textarea'},
    {key:'physical_notes',label:'Observações físicas',type:'textarea'},
    {key:'coach_notes',label:'Observações do treinador',type:'textarea'}
  ], columns:['athlete_id','assessment_date','height_cm','weight_kg'] }
};

const labels = {
  full_name:'Nome', birth_date:'Nascimento', emergency_contact:'Contato', active:'Ativo',
  name:'Nome', min_age:'Idade mín.', max_age:'Idade máx.', category_id:'Categoria',
  coach_name:'Treinador', training_days:'Dias', start_time:'Início', end_time:'Término',
  group_id:'Turma', session_date:'Data', subject:'Tema', athlete_id:'Atleta',
  session_id:'Sessão', status:'Situação', reference_month:'Referência', amount:'Valor',
  due_date:'Vencimento', paid_at:'Pago em', assessment_date:'Data', height_cm:'Altura',
  weight_kg:'Peso', username:'Usuário', role:'Perfil', phone:'Telefone'
};

function esc(v='') { return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function normalizeUsername(value) { return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

function renderLogin(error='') {
  root.innerHTML = `
    <main class="login-wrap"><section class="login-card">
      <div class="brand-mark brand-letter" role="img" aria-label="KTOQUE">K</div><p class="eyebrow">ESCOLINHA DE FUTEBOL</p><h1>Bem-vindo ao KTOQUE</h1>
      <p class="muted">Sua paixão pelo futebol começa aqui.</p>
      <form id="login-form">
        <label for="username">NOME DE USUÁRIO</label><input id="username" autocomplete="username" placeholder="Digite seu usuário" required>
        <label for="password">SENHA</label><input id="password" type="password" autocomplete="current-password" placeholder="Digite sua senha" required>
        <button type="submit">Entrar no aplicativo</button><p class="error" role="alert">${esc(error)}</p>
      </form>
      <button class="text-button" id="forgot">Esqueci minha senha</button>
      <p class="footnote">Acesso restrito a usuários cadastrados pela administração da escolinha.</p>
    </section></main>`;
  document.querySelector('#login-form').addEventListener('submit', login);
  document.querySelector('#forgot').addEventListener('click', () => { document.querySelector('.error').textContent='Para recuperar o acesso, solicite uma redefinição de senha à administração da escolinha.'; });
}

async function login(event) {
  event.preventDefault();
  const button=event.submitter, username=normalizeUsername(document.querySelector('#username').value), password=document.querySelector('#password').value;
  button.disabled=true; button.textContent='Entrando...';
  const {data,error}=await supabase.functions.invoke('username-login',{body:{username,password}});
  if(error || !data?.session) return renderLogin(data?.error || 'Não foi possível entrar. Confira os dados e tente novamente.');
  const {error:sessionError}=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
  if(sessionError) return renderLogin('Não foi possível iniciar sua sessão.');
  session=data.session; await loadProfile();
}

async function loadProfile() {
  const {data,error}=await supabase.from('profiles').select('full_name,username,role,must_change_password').eq('id',session.user.id).maybeSingle();
  if(error || !data) { await supabase.auth.signOut(); session=null; return renderLogin('Seu perfil não foi localizado. Solicite suporte à administração.'); }
  profile=data;
  if(profile.must_change_password) return renderChangePassword();
  renderDashboard();
}

function renderChangePassword(error='') {
  root.innerHTML=`<main class="login-wrap"><section class="login-card"><div class="brand-mark brand-letter">K</div><p class="eyebrow">PRIMEIRO ACESSO</p><h1>Crie sua senha</h1><p class="muted">Por segurança, altere a senha temporária para continuar.</p><form id="change-form"><label>NOVA SENHA</label><input id="newpass" type="password" minlength="8" required placeholder="Mínimo de 8 caracteres"><label>CONFIRME A NOVA SENHA</label><input id="confirm" type="password" minlength="8" required><button type="submit">Salvar nova senha</button><p class="error">${esc(error)}</p></form></section></main>`;
  document.querySelector('#change-form').addEventListener('submit',async e=>{
    e.preventDefault(); const a=document.querySelector('#newpass').value,b=document.querySelector('#confirm').value;
    if(a!==b) return renderChangePassword('As senhas não coincidem.');
    const {error}=await supabase.auth.updateUser({password:a});
    if(error) return renderChangePassword(error.message);
    const {error:updateError}=await supabase.from('profiles').update({must_change_password:false}).eq('id',session.user.id);
    if(updateError) return renderChangePassword('Senha alterada, mas não foi possível atualizar a confirmação. Entre novamente e contate a administração.');
    profile.must_change_password=false; renderDashboard();
  });
}

function renderDashboard() {
  const admin=profile.role==='admin';
  const items=admin
    ? [['athletes','Atletas','Cadastro e dados dos atletas'],['categories','Categorias','Faixas etárias e categorias'],['groups','Turmas','Organização das turmas'],['enrollments','Matrículas','Vincular atletas às turmas'],['sessions','Treinos','Agenda e conteúdo dos treinos'],['attendance','Frequência','Registro de presença'],['payments','Mensalidades','Controle de pagamentos'],['assessments','Avaliações','Registros de avaliação'],['users','Usuários','Perfis cadastrados']]
    : [['my-attendance','Minha frequência','Consulte suas presenças'],['my-payments','Mensalidades','Consulte suas mensalidades'],['my-training','Treinos','Consulte seus treinos']];
  root.innerHTML=`<div class="app-shell"><header><div class="brand-small"><span class="brand-small-mark brand-letter-small">K</span><strong>KTOQUE</strong></div><div class="user-area"><span>${esc(profile.full_name || 'Usuário')}</span><button id="logout" class="outline">Sair</button></div></header><main class="dashboard"><p class="eyebrow">ESCOLINHA DE FUTEBOL</p><h1>Olá, ${esc((profile.full_name||'usuário').split(' ')[0])}!</h1><p class="muted">Bem-vindo ao painel da KTOQUE.</p><section class="tiles">${items.map(([id,title,desc])=>`<button type="button" class="tile tile-button" data-module="${id}"><span class="tile-icon">⚽</span><h2>${title}</h2><p>${desc}</p><span class="tile-link">Abrir módulo →</span></button>`).join('')}</section></main></div>`;
  document.querySelector('#logout').addEventListener('click',async()=>{await supabase.auth.signOut();session=null;profile=null;cache={};renderLogin();});
  document.querySelectorAll('[data-module]').forEach(el=>el.addEventListener('click',()=>openModule(el.dataset.module)));
}

async function loadRows(table, select='*') {
  const {data,error}=await supabase.from(table).select(select).order('created_at',{ascending:false}).limit(300);
  if(error) throw error; return data||[];
}
async function openModule(id) {
  if(id==='users') return renderUsers();
  if(id==='my-attendance' || id==='my-payments' || id==='my-training') return renderStudentModule(id);
  currentModule=id; editingId=null;
  const cfg=modules[id]; if(!cfg) return renderDashboard();
  root.innerHTML='<div class="app-shell"><main class="dashboard"><p>Carregando dados...</p></main></div>';
  try {
    const data=await loadRows(cfg.table); cache[cfg.table]=data;
    const refs=[...new Set(cfg.fields.filter(f=>f.source).map(f=>f.source))];
    await Promise.all(refs.map(async t=>{const cols={categories:'id,name',training_groups:'id,name',training_sessions:'id,session_date,subject,group_id',athletes:'id,full_name'};cache[t]=await loadRows(t,cols[t]||'id');}));
    renderModule(id);
  } catch(e) { renderModuleError(e); }
}
function renderModuleError(e) {
  root.innerHTML=`<div class="app-shell"><main class="dashboard"><button class="back-button" id="back">← Voltar</button><h1>Não foi possível carregar</h1><p class="error light-error">${esc(e.message)}</p><button id="retry">Tentar novamente</button></main></div>`;
  document.querySelector('#back').onclick=renderDashboard;
  document.querySelector('#retry').onclick=()=>openModule(currentModule);
}
function displayValue(key,value) {
  if(value===null || value===undefined || value==='') return '—';
  if(key==='active') return value?'Sim':'Não';
  if(key==='training_days' && Array.isArray(value)) return value.join(', ');
  if(key==='amount') return Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  return String(value);
}
function relationName(field,value) {
  const list=cache[field.source]||[];
  const row=list.find(x=>x.id===value);
  return row ? (row[field.display] || row.name || row.full_name || row.session_date || value) : value;
}
function renderModule(id) {
  const cfg=modules[id], rows=cache[cfg.table]||[];
  root.innerHTML=`<div class="app-shell"><header><div class="brand-small"><span class="brand-small-mark brand-letter-small">K</span><strong>KTOQUE</strong></div><div class="user-area"><span>${esc(profile.full_name)}</span><button id="logout" class="outline">Sair</button></div></header><main class="dashboard module-page"><button class="back-button" id="back">← Voltar ao painel</button><div class="module-heading"><div><p class="eyebrow">ADMINISTRAÇÃO</p><h1>${cfg.title}</h1><p class="muted">${rows.length} registro(s) cadastrado(s)</p></div><button id="add" class="primary-action">＋ Novo cadastro</button></div><div id="module-message" role="status"></div><div id="module-form-area"></div><div class="table-wrap"><table><thead><tr>${cfg.columns.map(k=>`<th>${labels[k]||k}</th>`).join('')}<th>Ações</th></tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${cfg.columns.map(k=>{const f=cfg.fields.find(x=>x.key===k);let v=row[k];if(f?.source)v=relationName(f,v);return `<td>${esc(displayValue(k,v))}</td>`;}).join('')}<td class="actions"><button class="small-action" data-edit="${row.id}">Editar</button><button class="small-action danger-action" data-delete="${row.id}">Excluir</button></td></tr>`).join(''):`<tr><td colspan="${cfg.columns.length+1}" class="empty-cell">Nenhum registro cadastrado.</td></tr>`}</tbody></table></div></main></div>`;
  document.querySelector('#back').onclick=renderDashboard;
  document.querySelector('#logout').onclick=async()=>{await supabase.auth.signOut();session=null;profile=null;renderLogin();};
  document.querySelector('#add').onclick=()=>showForm(id,null);
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>showForm(id,rows.find(x=>x.id===b.dataset.edit)));
  document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteRow(id,b.dataset.delete));
}
function showForm(id,row) {
  editingId=row?.id||null;
  const cfg=modules[id];
  const fields=cfg.fields.map(f=>{
    const val=row?.[f.key]??f.default??'';
    if(f.type==='checkbox') return `<label class="check-field"><input name="${f.key}" type="checkbox" ${val?'checked':''}> ${f.label}</label>`;
    if(f.type==='textarea') return `<label>${f.label}<textarea name="${f.key}" rows="3">${esc(val)}</textarea></label>`;
    if(f.type==='select') {
      const options=f.source?(cache[f.source]||[]).map(x=>({value:x.id,label:x[f.display]||x.name||x.full_name||x.session_date})):f.options.map(x=>({value:x,label:x}));
      return `<label>${f.label}<select name="${f.key}" ${f.required?'required':''}><option value="">Selecione...</option>${options.map(o=>`<option value="${esc(o.value)}" ${o.value===val?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label>`;
    }
    return `<label>${f.label}<input name="${f.key}" type="${f.type}" ${f.step?`step="${f.step}"`:''} value="${esc(Array.isArray(val)?val.join(', '):val)}" ${f.required?'required':''}></label>`;
  }).join('');
  document.querySelector('#module-form-area').innerHTML=`<form id="record-form" class="record-form"><h2>${row?'Editar':'Novo'} cadastro</h2><div class="form-grid">${fields}</div><div class="form-actions"><button type="submit" class="primary-action">Salvar</button><button type="button" id="cancel-form" class="secondary-action">Cancelar</button></div><p class="error" id="form-error"></p></form>`;
  document.querySelector('#cancel-form').onclick=()=>document.querySelector('#module-form-area').innerHTML='';
  document.querySelector('#record-form').onsubmit=async e=>{
    e.preventDefault(); const form=e.currentTarget, payload={};
    for(const f of cfg.fields) {
      const el=form.elements.namedItem(f.key);
      if(f.type==='checkbox') payload[f.key]=el.checked;
      else if(f.type==='number') payload[f.key]=el.value===''?null:Number(el.value);
      else if(f.array) payload[f.key]=el.value.split(',').map(x=>x.trim()).filter(Boolean);
      else if(f.type==='datetime-local') payload[f.key]=el.value?new Date(el.value).toISOString():null;
      else payload[f.key]=el.value===''?null:el.value;
    }
    const save=form.querySelector('button[type=submit]'); save.disabled=true; save.textContent='Salvando...';
    const result=editingId
      ? await supabase.from(cfg.table).update(payload).eq('id',editingId)
      : await supabase.from(cfg.table).insert(payload);
    if(result.error) { document.querySelector('#form-error').textContent=result.error.message; save.disabled=false; save.textContent='Salvar'; return; }
    await openModule(id);
    const msg=document.querySelector('#module-message'); if(msg) msg.innerHTML='<p class="success-message">Cadastro salvo com sucesso.</p>';
  };
}
async function deleteRow(id,rowId) {
  if(!confirm('Deseja realmente excluir este registro?')) return;
  const cfg=modules[id],{error}=await supabase.from(cfg.table).delete().eq('id',rowId);
  if(error) { const msg=document.querySelector('#module-message'); msg.innerHTML=`<p class="error light-error">${esc(error.message)}</p>`; return; }
  await openModule(id); const msg=document.querySelector('#module-message'); if(msg) msg.innerHTML='<p class="success-message">Registro excluído.</p>';
}
async function renderUsers() {
  root.innerHTML='<div class="app-shell"><main class="dashboard"><p>Carregando usuários...</p></main></div>';
  const {data,error}=await supabase.from('profiles').select('id,full_name,username,phone,role,created_at').order('created_at',{ascending:false});
  if(error) return renderModuleError(error);
  root.innerHTML=`<div class="app-shell"><header><div class="brand-small"><span class="brand-small-mark brand-letter-small">K</span><strong>KTOQUE</strong></div><div class="user-area"><span>${esc(profile.full_name)}</span><button id="logout" class="outline">Sair</button></div></header><main class="dashboard module-page"><button class="back-button" id="back">← Voltar ao painel</button><p class="eyebrow">ADMINISTRAÇÃO</p><h1>Usuários</h1><p class="muted">Perfis vinculados ao aplicativo.</p><div class="table-wrap"><table><thead><tr><th>Nome</th><th>Usuário</th><th>Telefone</th><th>Perfil</th><th>Cadastro</th></tr></thead><tbody>${data.length?data.map(u=>`<tr><td>${esc(u.full_name)}</td><td>${esc(u.username)}</td><td>${esc(u.phone||'—')}</td><td>${esc(u.role)}</td><td>${new Date(u.created_at).toLocaleDateString('pt-BR')}</td></tr>`).join(''):'<tr><td colspan="5" class="empty-cell">Nenhum usuário cadastrado.</td></tr>'}</tbody></table></div><p class="notice">A criação de contas exige provisionamento seguro no serviço de autenticação; esta tela exibe os perfis já vinculados.</p></main></div>`;
  document.querySelector('#back').onclick=renderDashboard;
  document.querySelector('#logout').onclick=async()=>{await supabase.auth.signOut();session=null;profile=null;renderLogin();};
}
async function renderStudentModule(id) {
  const table=id==='my-attendance'?'attendance':id==='my-payments'?'payments':'training_sessions';
  const title=id==='my-attendance'?'Minha frequência':id==='my-payments'?'Mensalidades':'Treinos';
  const {data,error}=await supabase.from(table).select('*').limit(200);
  if(error) return renderModuleError(error);
  root.innerHTML=`<div class="app-shell"><main class="dashboard module-page"><button class="back-button" id="back">← Voltar</button><h1>${title}</h1><p class="muted">Consulte as informações disponibilizadas pela administração.</p><p class="notice">${data.length?data.length+' registro(s) encontrado(s).':'Ainda não há registros disponíveis para exibição.'}</p></main></div>`;
  document.querySelector('#back').onclick=renderDashboard;
}
renderLogin();
