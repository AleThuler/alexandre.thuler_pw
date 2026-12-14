// ---------- Utilitários ----------
const $ = (seletor) => document.querySelector(seletor);

// Formata número no padrão brasileiro com 2 casas (ex.: 97,70)
const fmt = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- 01 - Conversor de temperatura ----------
const campoValor = $('#valor');
const selectEscala = $('#escala');
const saida = $('#resultado');
const saidaFormula = $('#formula');

// Zero absoluto: nenhuma temperatura pode ser menor que isso
const ZERO_ABSOLUTO = { C: -273.15, F: -459.67 };

function mostrarResultado(texto, erro = false) {
  saida.textContent = texto;
  saida.classList.toggle('erro', erro);
}

function atualizarRotulo() {
  $('#un-origem').textContent = selectEscala.value === 'C' ? '°C' : '°F';
}

function converter() {
  saidaFormula.textContent = '';
  const texto = campoValor.value.trim().replace(',', '.'); // aceita vírgula

  // Validação 1: campo vazio
  if (texto === '') return mostrarResultado('Digite uma temperatura para converter.', true);

  // Validação 2: não é número (Number('abc') dá NaN)
  const valor = Number(texto);
  if (!Number.isFinite(valor)) return mostrarResultado('Valor inválido. Use apenas números, como 36,5 ou -10.', true);

  // Validação 3: abaixo do zero absoluto
  const origem = selectEscala.value;
  if (valor < ZERO_ABSOLUTO[origem]) {
    return mostrarResultado(`Essa temperatura não existe: o mínimo possível é ${ZERO_ABSOLUTO[origem]} °${origem}.`, true);
  }

  if (origem === 'C') {
    mostrarResultado(`${fmt(valor)} °C = ${fmt(valor * 9 / 5 + 32)} °F`);
    saidaFormula.textContent = 'Fórmula: °F = °C × 9/5 + 32';
  } else {
    mostrarResultado(`${fmt(valor)} °F = ${fmt((valor - 32) * 5 / 9)} °C`);
    saidaFormula.textContent = 'Fórmula: °C = (°F − 32) × 5/9';
  }
}

$('#form-temp').addEventListener('submit', (e) => { e.preventDefault(); converter(); });
selectEscala.addEventListener('change', atualizarRotulo);

// Bônus: inverte a escala de origem
$('#inverter').addEventListener('click', () => {
  selectEscala.value = selectEscala.value === 'C' ? 'F' : 'C';
  atualizarRotulo();
  if (campoValor.value.trim() !== '') converter();
});

// Bônus: limpa campo e resultado
$('#limpar').addEventListener('click', () => {
  campoValor.value = '';
  mostrarResultado('');
  saidaFormula.textContent = '';
  campoValor.focus();
});

// ---------- 04 - Seja feliz e respeite o próximo ----------
const MENSAGENS = [
  'Pedir ajuda não é fraqueza. É assim que todo mundo aprende.',
  'Cada pessoa tem um ritmo. Esperar o colega também é trabalho em equipe.',
  'Código bom é aquele que todo mundo da equipe consegue entender, e respeito é parte disso.',
  'Elogie o esforço de alguém hoje. Pode mudar o dia dessa pessoa.',
  'Diferenças de ideias, de origem e de jeito de ser deixam a turma mais criativa.',
  'Errar faz parte de programar. Corrigir juntos é melhor do que apontar o dedo.',
];
let ultima = -1;

$('#nova-msg').addEventListener('click', () => {
  let i;
  do { i = Math.floor(Math.random() * MENSAGENS.length); } while (i === ultima); // não repete a anterior
  ultima = i;
  $('#mensagem').textContent = MENSAGENS[i];
});

// Mural de recados guardado no localStorage do navegador
const CHAVE = 'fisica.mural';
function carregarMural() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return Array.isArray(salvo) ? salvo : [];
  } catch { return []; }
}
let recados = carregarMural();

function desenharMural() {
  const ul = $('#mural');
  ul.innerHTML = '';
  recados.forEach((r) => {
    const li = document.createElement('li');
    li.textContent = r; // textContent evita injeção de HTML
    ul.appendChild(li);
  });
}

$('#form-mural').addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = $('#recado').value.trim();
  if (texto.length < 3) {
    $('#erro-mural').textContent = 'Escreva um recado com pelo menos 3 letras.';
    return;
  }
  $('#erro-mural').textContent = '';
  recados.unshift(texto);          // novo recado vai para o topo
  recados = recados.slice(0, 20);  // guarda no máximo 20
  try { localStorage.setItem(CHAVE, JSON.stringify(recados)); } catch {}
  $('#recado').value = '';
  desenharMural();
});

atualizarRotulo();
desenharMural();
