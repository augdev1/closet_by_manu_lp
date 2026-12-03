import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const ROOT = process.cwd();

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(full), `Arquivo obrigatório ausente: ${relPath}`);
  return fs.readFileSync(full, "utf8");
}

function runEvals() {
  console.log("Executando evals de qualidade, marca, acessibilidade e deploy...");

  const requiredFiles = [
    "index.html",
    "catalogo.html",
    "styles/main.css",
    "scripts/app.js",
    "assets/favicon.svg",
    "vercel.json",
    "tests/evals.mjs",
    "tests/harness.mjs",
    ".github/workflows/ci.yml"
  ];

  for (const file of requiredFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `Arquivo obrigatório ausente: ${file}`);
  }

  // 1. Integridade do vercel.json
  const vercelRaw = readText("vercel.json");
  const vercel = JSON.parse(vercelRaw);
  assert.equal(vercel.cleanUrls, true, "vercel.json deve definir cleanUrls: true");

  const serializedHeaders = JSON.stringify(vercel.headers || []);
  for (const headerName of ["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Cache-Control"]) {
    assert.ok(serializedHeaders.includes(headerName), `Header ausente em vercel.json: ${headerName}`);
  }
  assert.ok(serializedHeaders.includes("immutable"), "Cache-Control immutable deve estar configurado para imagens");
  assert.ok(serializedHeaders.includes("must-revalidate"), "Cache-Control must-revalidate deve estar configurado para HTML");

  // 2. Dados reais do negócio e ausência de placeholders genéricos
  const indexHtml = readText("index.html");
  const catalogHtml = readText("catalogo.html");
  const appJs = readText("scripts/app.js");
  const mainCss = readText("styles/main.css");

  const combinedSource = `${indexHtml}\n${catalogHtml}\n${appJs}`;
  for (const token of [
    "Closet By Manu",
    "5592994334600",
    "(92) 99433-4600",
    "@Closet.Manu",
    "Parque das Laranjeiras",
    "Flores",
    "Manaus"
  ]) {
    assert.ok(combinedSource.includes(token), `Dado real do negócio ausente: ${token}`);
  }

  assert.ok(
    !combinedSource.includes("NOME DO NEGÓCIO"),
    "Regressão detectada: placeholder genérico encontrado no código"
  );

  // 3. Tokens 60-30-10, @property --border-angle e reduced motion
  for (const cssToken of [
    ":root",
    "--bg-base:",
    "--brand-secondary:",
    "--brand-primary:",
    "--cta-primary:",
    "@property --border-angle",
    "conic-gradient",
    "@media (prefers-reduced-motion: reduce)",
    "min-height: 44px",
    "min-width: 44px"
  ]) {
    assert.ok(mainCss.includes(cssToken), `Regra CSS obrigatória ausente em styles/main.css: ${cssToken}`);
  }

  // 4. Acessibilidade e estrutura HTML
  for (const [name, html] of [["index.html", indexHtml], ["catalogo.html", catalogHtml]]) {
    assert.ok(html.includes('lang="pt-BR"'), `${name} deve definir lang="pt-BR"`);
    assert.ok(html.includes('name="viewport"'), `${name} deve definir meta viewport`);
    assert.ok(html.includes('rel="icon"'), `${name} deve definir favicon`);
    assert.ok(html.includes('aria-expanded="false"'), `${name} deve possuir botão de menu com aria-expanded`);
    assert.ok(html.includes("aria-label="), `${name} deve possuir aria-label em botões de ícone`);
    assert.ok(!/CacheStorage|localStorage/i.test(html.split("<footer")[1] || ""), `${name} não deve exibir textos técnicos de cache no rodapé`);
  }

  // 5. Cache silencioso no JS
  assert.ok(appJs.includes("caches.open"), "scripts/app.js deve implementar CacheStorage API");
  assert.ok(appJs.includes("localStorage"), "scripts/app.js deve implementar persistência em localStorage");
  assert.ok(appJs.includes('mode: "no-cors"'), "scripts/app.js deve usar mode: 'no-cors' para CDNs externas");

  console.log("✓ Todos os evals passaram com sucesso.");
}

runEvals();
