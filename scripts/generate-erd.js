#!/usr/bin/env node
// ============================================================
// RentCar SaaS — ERD Generator
// ------------------------------------------------------------
// Usage: node scripts/generate-erd.js
//
// Reads the Prisma schema and regenerates a Mermaid ERD
// (erd/rentcar-erd.mmd) reflecting the actual models and
// relationships. Keeps the ERD in sync with the schema.
// ============================================================

const fs = require('fs');
const path = require('path');

const SCHEMA_PATH = path.join(__dirname, '..', 'prisma', 'schema.prisma');
const ERD_PATH = path.join(__dirname, '..', 'erd', 'rentcar-erd.mmd');

// Scalar + known native Prisma types are NOT relations.
const SCALAR_TYPES = new Set([
  'String', 'Boolean', 'Int', 'BigInt', 'Float', 'Decimal', 'DateTime', 'Json',
  'Bytes', 'Unsupported',
]);

// Enum types are declared as `enum X { ... }` in the schema.
function collectEnums(schema) {
  const enums = new Set();
  const regex = /^enum\s+(\w+)\s*\{/gm;
  let m;
  while ((m = regex.exec(schema)) !== null) enums.add(m[1]);
  return enums;
}

function collectModelNames(schema) {
  const names = new Set();
  const regex = /^model\s+(\w+)\s*\{/gm;
  let m;
  while ((m = regex.exec(schema)) !== null) names.add(m[1]);
  return names;
}

function stripAnnotations(expr) {
  // Remove `@map(...)`, `@db.X`, `@relation(...)`, `@unique`, `@default(...)` etc.
  return expr
    .replace(/@[A-Za-z]+\([^)]*\)/g, '')
    .replace(/@[A-Za-z]+/g, '')
    .trim();
}

function parseModels(schema, enumSet, modelNames) {
  const models = [];
  const regex = /^model\s+(\w+)\s*\{([\s\S]*?)\n\}/gm;
  let m;
  while ((m = regex.exec(schema)) !== null) {
    const name = m[1];
    const body = m[2];
    const fields = [];
    const relations = [];
    const lineRegex = /^\s*(\w+)\s+([^\s#]*)\s+([^#]*?)(?=\s*(@@|$)|$)/gm;
    // Simpler per-line parser:
    for (const rawLine of body.split('\n')) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('@') || trimmed.startsWith('@@')) continue;
      const tokens = trimmed.split(/\s+/);
      const fieldName = tokens[0];
      const rawType = tokens[1];
      if (!fieldName || !rawType) continue;
      // Normalize: strip list [], optional ?, and native @db annotations handled separately.
      const isList = rawType.endsWith('[]');
      let baseType = isList ? rawType.slice(0, -2) : rawType;
      if (baseType.endsWith('?')) baseType = baseType.slice(0, -1);
      if (SCALAR_TYPES.has(baseType) || enumSet.has(baseType)) {
        fields.push({ name: fieldName, type: baseType });
      } else if (modelNames.has(baseType)) {
        relations.push({ field: fieldName, type: baseType, isList });
      } else {
        // Unrecognized (e.g., unknown scalar) — treat as scalar field
        fields.push({ name: fieldName, type: baseType });
      }
    }
    models.push({ name, fields, relations });
  }
  return models;
}

function toMermaid(models) {
  const lines = [];
  lines.push('erDiagram');
  for (const model of models) {
    lines.push(`    ${model.name} {`);
    for (const f of model.fields) {
      const type = f.type;
      lines.push(`        ${type} ${f.name} ${f.name === 'id' ? 'PK' : ''}`.trim());
    }
    lines.push('    }');
  }
  const seen = new Set();
  for (const model of models) {
    for (const rel of model.relations) {
      const key = [model.name, rel.type, rel.field].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      const card1 = rel.isList ? '}o' : '||';
      const card2 = 'o{';
      lines.push(`    ${model.name} ${card1}--${card2} ${rel.type} : "${rel.field}"`);
    }
  }
  return lines.join('\n') + '\n';
}

function main() {
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const header = `%% ============================================================\n%% RentCar SaaS — ERD (generated from prisma/schema.prisma)\n%% Regenerate with: npm run db:erd\n%% ============================================================\n`;
  const enums = collectEnums(schema);
  const modelsNames = collectModelNames(schema);
  const models = parseModels(schema, enums, modelsNames);
  const content = header + toMermaid(models);
  fs.mkdirSync(path.dirname(ERD_PATH), { recursive: true });
  fs.writeFileSync(ERD_PATH, content);
  console.log(`Generated ERD with ${models.length} models -> erd/rentcar-erd.mmd`);
}

main();
