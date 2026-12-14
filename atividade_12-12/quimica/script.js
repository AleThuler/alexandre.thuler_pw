// ---------- Utilitários ----------
const $ = (seletor) => document.querySelector(seletor);

// Evita que texto digitado vire HTML (segurança básica)
const esc = (t) => String(t).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Formata número com até 4 casas, no padrão brasileiro
const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 4 });

// Classifica pela escala de pH
function classe(ph) {
  if (Math.abs(ph - 7) < 0.05) return 'Neutra';
  return ph < 7 ? 'Ácida' : 'Básica';
}

// ---------- Rotas (navegação pelo #hash da URL) ----------
function rota() {
  let id = location.hash.slice(1) || 'inicio';
  if (!document.getElementById(id)) id = 'inicio';
  document.querySelectorAll('.page').forEach((p) => (p.hidden = p.id !== id));
  document.querySelectorAll('nav a').forEach((a) =>
    a.classList.toggle('ativo', a.hash === '#' + id));
}
addEventListener('hashchange', rota);
rota();

// ---------- Calculadora ----------
function mostrar(idResultado, texto, erro = false) {
  const el = $(idResultado);
  el.textContent = texto;
  el.classList.toggle('erro', erro);
}

// pH e pOH
$('#form-ph').addEventListener('submit', (e) => {
  e.preventDefault();
  const c = parseFloat($('#ph-conc').value);
  if (!(c > 0)) return mostrar('#res-ph', 'Informe uma concentração maior que zero.', true);
  // Ácido forte: pH = -log[H+]. Base forte: pOH = -log[OH-] e pH = 14 - pOH
  const ph = $('#ph-tipo').value === 'acido' ? -Math.log10(c) : 14 + Math.log10(c);
  mostrar('#res-ph', `pH = ${fmt(ph)} | pOH = ${fmt(14 - ph)} | Solução ${classe(ph).toLowerCase()}`);
});

// Molaridade
$('#form-mol').addEventListener('submit', (e) => {
  e.preventDefault();
  const m = parseFloat($('#mol-massa').value);
  const mm = parseFloat($('#mol-mm').value);
  const v = parseFloat($('#mol-vol').value);
  if (!(m > 0 && mm > 0 && v > 0)) return mostrar('#res-mol', 'Preencha os três campos com valores maiores que zero.', true);
  mostrar('#res-mol', `Molaridade = ${fmt(m / (mm * v))} mol/L`);
});

// Diluição
$('#form-dil').addEventListener('submit', (e) => {
  e.preventDefault();
  const c1 = parseFloat($('#dil-c1').value);
  const v1 = parseFloat($('#dil-v1').value);
  const c2 = parseFloat($('#dil-c2').value);
  if (!(c1 > 0 && v1 > 0 && c2 > 0)) return mostrar('#res-dil', 'Preencha os três campos com valores maiores que zero.', true);
  if (c2 >= c1) return mostrar('#res-dil', 'Em uma diluição, C2 deve ser menor que C1.', true);
  const v2 = (c1 * v1) / c2;
  mostrar('#res-dil', `Volume final = ${fmt(v2)} mL (adicionar ${fmt(v2 - v1)} mL de água)`);
});

// ---------- CRUD de substâncias (localStorage) ----------
const CHAVE = 'labquimica.substancias';
const INICIAIS = [
  { id: 1, nome: 'Suco de limão', formula: 'C6H8O7', ph: 2.0, obs: 'Ácido cítrico' },
  { id: 2, nome: 'Vinagre', formula: 'CH3COOH', ph: 2.4, obs: 'Ácido acético' },
  { id: 3, nome: 'Café', formula: '', ph: 5.0, obs: 'Levemente ácido' },
  { id: 4, nome: 'Água pura', formula: 'H2O', ph: 7.0, obs: 'A 25 °C' },
  { id: 5, nome: 'Bicarbonato de sódio', formula: 'NaHCO3', ph: 8.3, obs: 'Em solução' },
  { id: 6, nome: 'Amônia doméstica', formula: 'NH3', ph: 11.6, obs: 'Produto de limpeza' },
];

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return Array.isArray(salvo) ? salvo : INICIAIS;
  } catch {
    return INICIAIS; // localStorage indisponível ou dado corrompido
  }
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch {}
}

let lista = carregar();

// READ: desenha a tabela aplicando busca e filtro
function desenhar() {
  const termo = $('#busca').value.trim().toLowerCase();
  const filtro = $('#filtro').value;
  const visiveis = lista.filter((s) =>
    (s.nome + ' ' + s.formula).toLowerCase().includes(termo) &&
    (!filtro || classe(s.ph) === filtro));

  $('#tabela').innerHTML = visiveis.map((s) => `
    <tr>
      <td>${esc(s.nome)}</td>
      <td>${esc(s.formula || '-')}</td>
      <td>${fmt(s.ph)}</td>
      <td><span class="tag">${classe(s.ph)}</span></td>
      <td>${esc(s.obs || '-')}</td>
      <td>
        <button class="link" data-acao="editar" data-id="${s.id}">Editar</button>
        <button class="link perigo" data-acao="excluir" data-id="${s.id}">Excluir</button>
      </td>
    </tr>`).join('');
  $('#vazio').hidden = visiveis.length > 0;
}

// CREATE / UPDATE: o campo oculto #sub-id decide qual dos dois
$('#form-sub').addEventListener('submit', (e) => {
  e.preventDefault();
  const dados = {
    nome: $('#sub-nome').value.trim(),
    formula: $('#sub-formula').value.trim(),
    ph: parseFloat($('#sub-ph').value),
    obs: $('#sub-obs').value.trim(),
  };
  const id = Number($('#sub-id').value);
  if (id) {
    lista = lista.map((s) => (s.id === id ? { ...s, ...dados } : s));
  } else {
    lista.push({ id: Date.now(), ...dados });
  }
  salvar();
  limparForm();
  desenhar();
});

// Botões Editar e Excluir (delegação de eventos na tabela)
$('#tabela').addEventListener('click', (e) => {
  const botao = e.target.closest('button');
  if (!botao) return;
  const id = Number(botao.dataset.id);

  if (botao.dataset.acao === 'excluir') {
    if (confirm('Excluir esta substância?')) {
      lista = lista.filter((s) => s.id !== id); // DELETE
      salvar();
      desenhar();
    }
  } else {
    const s = lista.find((x) => x.id === id); // carrega no formulário
    $('#sub-id').value = s.id;
    $('#sub-nome').value = s.nome;
    $('#sub-formula').value = s.formula;
    $('#sub-ph').value = s.ph;
    $('#sub-obs').value = s.obs;
    $('#titulo-form').textContent = 'Editar substância';
    $('#cancelar').hidden = false;
    $('#form-sub').scrollIntoView({ behavior: 'smooth' });
  }
});

function limparForm() {
  $('#form-sub').reset();
  $('#sub-id').value = '';
  $('#titulo-form').textContent = 'Nova substância';
  $('#cancelar').hidden = true;
}
$('#cancelar').addEventListener('click', limparForm);
$('#busca').addEventListener('input', desenhar);
$('#filtro').addEventListener('change', desenhar);

desenhar();
