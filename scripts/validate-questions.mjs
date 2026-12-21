import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dbPath = resolve(process.cwd(), 'src/data/questions.json');
const raw = readFileSync(dbPath, 'utf8');
const db = JSON.parse(raw);

const errors = [];

if (!db.version || !Array.isArray(db.categories) || !Array.isArray(db.questions)) {
  errors.push('Database must contain version, categories array, and questions array.');
}

const categoryIds = new Set();
for (const cat of db.categories) {
  if (!cat.id || !cat.name || !cat.shortName || !cat.description) {
    errors.push(`Category missing required fields: ${JSON.stringify(cat)}`);
  }
  if (categoryIds.has(cat.id)) {
    errors.push(`Duplicate category id: ${cat.id}`);
  }
  categoryIds.add(cat.id);
}

const questionIds = new Set();
const perCategory = new Map();
const answerDist = [0, 0, 0, 0];
const diffDist = { senior: 0, staff: 0 };

for (const q of db.questions) {
  if (!q.id || typeof q.id !== 'string') errors.push(`Invalid question id: ${JSON.stringify(q)}`);
  if (questionIds.has(q.id)) errors.push(`Duplicate question id: ${q.id}`);
  questionIds.add(q.id);

  if (!categoryIds.has(q.category)) {
    errors.push(`Question ${q.id} references unknown category "${q.category}"`);
  }
  perCategory.set(q.category, (perCategory.get(q.category) ?? 0) + 1);

  if (!['senior', 'staff'].includes(q.difficulty)) {
    errors.push(`Question ${q.id} has invalid difficulty "${q.difficulty}"`);
  } else {
    diffDist[q.difficulty]++;
  }

  if (!q.question || q.question.trim().length < 15) {
    errors.push(`Question ${q.id} text is too short or missing`);
  }

  if (!Array.isArray(q.options) || q.options.length !== 4) {
    errors.push(`Question ${q.id} must have exactly 4 options`);
  } else {
    const uniqueOpts = new Set(q.options.map((o) => String(o).trim()));
    if (uniqueOpts.size !== 4) {
      errors.push(`Question ${q.id} has duplicate options`);
    }
    if (q.options.some((o) => !String(o).trim())) {
      errors.push(`Question ${q.id} has an empty option`);
    }
  }

  if (![0, 1, 2, 3].includes(q.correctIndex)) {
    errors.push(`Question ${q.id} has invalid correctIndex: ${q.correctIndex}`);
  } else {
    answerDist[q.correctIndex]++;
  }

  if (!q.explanation || q.explanation.trim().length < 25) {
    errors.push(`Question ${q.id} explanation is missing or too short`);
  }

  if (!Array.isArray(q.tags) || q.tags.length === 0) {
    errors.push(`Question ${q.id} must include at least one tag`);
  }

  if (!q.readMore || typeof q.readMore !== 'object') {
    errors.push(`Question ${q.id} is missing readMore link`);
  } else {
    if (!q.readMore.title || !String(q.readMore.title).trim()) {
      errors.push(`Question ${q.id} readMore.title is empty`);
    }
    try {
      const parsed = new URL(q.readMore.url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push(`Question ${q.id} readMore.url must use http/https: ${q.readMore.url}`);
      }
    } catch {
      errors.push(`Question ${q.id} has invalid readMore.url: ${q.readMore.url}`);
    }
  }
}

console.log(`Categories: ${db.categories.length}`);
console.log(`Questions:  ${db.questions.length}`);
console.log('Per category:');
for (const cat of db.categories) {
  console.log(`  - ${cat.id}: ${perCategory.get(cat.id) ?? 0}`);
}
console.log(`Answer index distribution [0,1,2,3]: ${JSON.stringify(answerDist)}`);
console.log(`Difficulty distribution: senior=${diffDist.senior}, staff=${diffDist.staff}`);

if (errors.length > 0) {
  console.error('\nValidation errors:');
  for (const e of errors) console.error('  ✗', e);
  process.exit(1);
}

console.log('\n✓ Question database is valid.');
