import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const statuses = new Set(['todo', 'doing', 'review', 'done', 'blocked']);
const readJson = async (name) => JSON.parse(await readFile(path.join(root, name), 'utf8'));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const isMoney = (value) => Number.isSafeInteger(value) && value >= 0;

function validatePlan(plan) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(plan.updatedAt), 'Data aggiornamento del piano mancante.');
  assert(Array.isArray(plan.milestones) && plan.milestones.length > 0, 'Milestone mancanti.');
  assert(Array.isArray(plan.tasks) && plan.tasks.length > 0, 'Attività mancanti.');
  const milestones = new Set();
  for (const milestone of plan.milestones) {
    assert(milestone.id && !milestones.has(milestone.id), `Milestone duplicata: ${milestone.id}`);
    assert(milestone.name && /^\d{4}-\d{2}-\d{2}$/.test(milestone.target), `Milestone incompleta: ${milestone.id}`);
    milestones.add(milestone.id);
  }
  const byId = new Map();
  for (const task of plan.tasks) {
    assert(typeof task.id === 'string' && /^[A-Z]+-\d{3}$/.test(task.id), 'ID attività non valido.');
    assert(!byId.has(task.id), `Attività duplicata: ${task.id}`);
    assert(typeof task.title === 'string' && task.title.trim(), `Titolo mancante: ${task.id}`);
    assert(milestones.has(task.milestone), `Milestone sconosciuta: ${task.id}`);
    assert(statuses.has(task.status), `Stato non valido: ${task.id}`);
    assert(Array.isArray(task.dependsOn), `Dipendenze mancanti: ${task.id}`);
    assert(new Set(task.dependsOn).size === task.dependsOn.length, `Dipendenze ripetute: ${task.id}`);
    assert(Array.isArray(task.acceptance) && task.acceptance.length > 0 && task.acceptance.every((x) => typeof x === 'string' && x.trim()), `Criteri mancanti: ${task.id}`);
    assert(typeof task.evidence === 'string' && typeof task.blocker === 'string', `Campi evidenza o blocco mancanti: ${task.id}`);
    assert(task.status !== 'done' || task.evidence.trim(), `Attività conclusa senza evidenza: ${task.id}`);
    assert(task.status !== 'blocked' || task.blocker.trim(), `Attività bloccata senza motivo: ${task.id}`);
    byId.set(task.id, task);
  }
  for (const task of plan.tasks) {
    for (const dependency of task.dependsOn) {
      assert(byId.has(dependency), `Dipendenza inesistente ${dependency} per ${task.id}`);
      if (['doing', 'review', 'done'].includes(task.status)) {
        assert(byId.get(dependency).status === 'done', `Dipendenza incompleta ${dependency} per ${task.id}`);
      }
    }
  }
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    assert(!visiting.has(id), `Ciclo di dipendenze rilevato in ${id}`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id).dependsOn) visit(dependency);
    visiting.delete(id);
    visited.add(id);
  }
  for (const task of plan.tasks) visit(task.id);
  return byId;
}

function validateFixture(data) {
  assert(data.demo === true && data.notice, 'La fixture deve essere identificata come demo.');
  assert(data.restaurant?.currency === 'EUR', 'Valuta demo non valida.');
  const categories = new Set(data.categories.map((category) => category.id));
  assert(categories.size === data.categories.length, 'Categorie duplicate.');
  const products = new Map();
  for (const product of data.products) {
    assert(!products.has(product.id), `Prodotto duplicato: ${product.id}`);
    assert(categories.has(product.categoryId) && isMoney(product.basePriceCents), `Categoria o prezzo non valido: ${product.id}`);
    assert(product.allergenInformationStatus === 'demo_unverified', `Allergeni demo non segnalati: ${product.id}`);
    const groupIds = new Set();
    for (const group of product.optionGroups) {
      assert(!groupIds.has(group.id), `Gruppo duplicato: ${product.id}/${group.id}`);
      groupIds.add(group.id);
      assert(Number.isInteger(group.min) && Number.isInteger(group.max) && group.min >= 0 && group.min <= group.max && group.max <= group.options.length, `Limiti opzioni non validi: ${group.id}`);
      const optionIds = new Set();
      for (const option of group.options) {
        assert(!optionIds.has(option.id) && isMoney(option.priceCents), `Opzione duplicata o prezzo non valido: ${group.id}/${option.id}`);
        optionIds.add(option.id);
      }
    }
    products.set(product.id, product);
  }
  const scenario = data.acceptanceScenario;
  const product = products.get(scenario.productId);
  assert(product && Number.isSafeInteger(scenario.quantity) && scenario.quantity > 0, 'Scenario demo non valido.');
  const allowedGroups = new Set(product.optionGroups.map((group) => group.id));
  assert(Object.keys(scenario.selections).every((id) => allowedGroups.has(id)), 'Gruppo sconosciuto nello scenario.');
  let total = product.basePriceCents;
  for (const group of product.optionGroups) {
    const selected = scenario.selections[group.id] ?? [];
    assert(new Set(selected).size === selected.length && selected.length >= group.min && selected.length <= group.max, `Selezione non valida nello scenario: ${group.id}`);
    for (const id of selected) {
      const option = group.options.find((candidate) => candidate.id === id);
      assert(option, `Opzione sconosciuta nello scenario: ${id}`);
      total += option.priceCents;
    }
  }
  assert(total * scenario.quantity === scenario.expectedTotalCents, 'Totale atteso dello scenario incoerente.');
}

async function checkLinks(directory = root) {
  let checked = 0;
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || ['node_modules', 'locali-reali', 'webapp', 'asset-staging', 'recovery'].includes(entry.name)) continue;
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) checked += await checkLinks(filename);
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const content = await readFile(filename, 'utf8');
    for (const match of content.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1];
      if (/^(https?:|#)/.test(target)) continue;
      const resolved = path.resolve(directory, decodeURIComponent(target.split('#')[0]));
      const relative = path.relative(root, resolved);
      assert(!relative.startsWith('..') && !path.isAbsolute(relative), `Link esterno al progetto: ${target}`);
      try { await stat(resolved); } catch { throw new Error(`Link mancante in ${path.relative(root, filename)}: ${target}`); }
      checked++;
    }
  }
  return checked;
}

function showStatus(plan, byId) {
  console.log(`Kebab | Piano aggiornato al ${plan.updatedAt}`);
  const demoComplete = byId.get('QA-001')?.status === 'done';
  console.log(demoComplete ? 'Demo segnata come collaudata: consultare le evidenze nel backlog.\n' : 'Demo ancora da completare e collaudare: consultare le attività M1.\n');
  const labels = { todo: 'Da fare', doing: 'In corso', review: 'In verifica', done: 'Concluso', blocked: 'Bloccato' };
  for (const milestone of plan.milestones) {
    const tasks = plan.tasks.filter((task) => task.milestone === milestone.id);
    const complete = tasks.filter((task) => task.status === 'done').length;
    console.log(`${milestone.id} ${milestone.name}: ${complete}/${tasks.length} concluse | obiettivo ${milestone.target}`);
  }
  console.log('\nAttività attive o bloccate:');
  const active = plan.tasks.filter((task) => ['doing', 'review', 'blocked'].includes(task.status));
  if (!active.length) console.log('Nessuna.');
  for (const task of active) console.log(`${task.id} | ${labels[task.status]} | ${task.title}${task.blocker ? ` | ${task.blocker}` : ''}`);
  const ready = plan.tasks.filter((task) => task.status === 'todo' && task.dependsOn.every((id) => byId.get(id).status === 'done'));
  console.log('\nProssime attività con dipendenze completate:');
  for (const task of ready) console.log(`${task.id} | ${task.title}`);
  if (!ready.length) console.log('Nessuna: verificare le attività in corso o i blocchi.');
  console.log('\nIl comando legge il piano. Aggiornare stati ed evidenze in planning/backlog.json.');
}

try {
  const command = process.argv[2] ?? 'status';
  assert(['status', 'check'].includes(command), 'Uso: node scripts/project.mjs [status|check]');
  const plan = await readJson('planning/backlog.json');
  const byId = validatePlan(plan);
  if (command === 'status') {
    showStatus(plan, byId);
  } else {
    validateFixture(await readJson('fixtures/istanbul-kebab.json'));
    const links = await checkLinks();
    console.log(`Verifica riuscita: ${plan.tasks.length} attività, ${plan.milestones.length} milestone, dipendenze senza cicli, ${links} link locali e scenario demo da 650 centesimi coerenti.`);
    console.log('Questo controllo verifica il piano e i dati di esempio; non collauda un’applicazione.');
  }
} catch (error) {
  console.error(`Verifica fallita: ${error.message}`);
  process.exitCode = 1;
}
