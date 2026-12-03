import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const ROOT = process.cwd();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp"
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
      let pathname = decodeURIComponent(reqUrl.pathname);

      if (pathname === "/") pathname = "/index.html";
      let filePath = path.join(ROOT, pathname);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        const htmlCandidate = `${filePath}.html`;
        if (fs.existsSync(htmlCandidate)) {
          filePath = htmlCandidate;
        } else {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function validatePage({ browser, baseUrl, route, viewport, label }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(String(err));
  });

  await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle", timeout: 45000 });

  // 1. Favicon carregando com HTTP 200
  const faviconHref = await page.locator('link[rel="icon"]').getAttribute("href");
  assert.ok(faviconHref, `[${label}] Favicon link ausente`);
  const favRes = await page.request.get(new URL(faviconHref, baseUrl).toString());
  assert.equal(favRes.status(), 200, `[${label}] Favicon retornou status ${favRes.status()}`);

  // 2. Zero overflow horizontal inicial
  const overflowInitial = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflowInitial, false, `[${label}] Overflow horizontal detectado antes do scroll`);

  // 3. Imagens carregadas (naturalWidth > 0), incluindo lazy-loaded abaixo da dobra
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    for (const img of imgs) {
      img.scrollIntoView({ behavior: "instant", block: "center" });
    }
    window.scrollTo(0, 0);
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((res) => {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", res, { once: true });
          setTimeout(res, 8000);
        });
      })
    );
  });

  const brokenImgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll("img"))
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.src)
  );
  assert.equal(brokenImgs.length, 0, `[${label}] Imagens quebradas: ${brokenImgs.join(", ")}`);

  // 4. Scroll effects: Glasmorfismo no header + Parallax + Scroll Reveal
  await page.evaluate(() => {
    const firstReveal = document.querySelector("[data-reveal]");
    const targetY = firstReveal ? Math.max(420, firstReveal.getBoundingClientRect().top + window.scrollY - 300) : 420;
    window.scrollTo(0, targetY);
  });
  await page.waitForTimeout(450);

  const headerScrolled = await page.locator("#site-header").evaluate((el) => el.classList.contains("is-scrolled"));
  assert.equal(headerScrolled, true, `[${label}] Header deve ativar classe .is-scrolled após scrollY > 20`);

  const parallaxMoved = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll("[data-parallax]"));
    return els.some((el) => el.style.transform && el.style.transform.includes("translate3d"));
  });
  assert.equal(parallaxMoved, true, `[${label}] Parallax [data-parallax] deve atualizar translate3d no scroll`);

  const revealedCount = await page.evaluate(() => document.querySelectorAll("[data-reveal].is-visible").length);
  assert.ok(revealedCount > 0, `[${label}] Scroll reveal deve marcar elementos como .is-visible`);

  // 5. Padronização dos CTAs WhatsApp
  const waLinksValid = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href*="wa.me"]'));
    return links.length > 0 && links.every((a) => a.href.includes("5592994334600"));
  });
  assert.equal(waLinksValid, true, `[${label}] Links de WhatsApp devem estar padronizados com 5592994334600`);

  // 6. Testar interatividade específica
  if (route === "/catalogo") {
    const filterButtons = page.locator("#category-bar button");
    assert.ok((await filterButtons.count()) >= 4, `[${label}] Barra de categorias deve ter filtros`);
    await filterButtons.nth(1).click();
    await page.waitForTimeout(150);
    assert.ok((await page.locator("#lookbook-grid article").count()) >= 1, `[${label}] Filtro deve renderizar looks`);
  }

  // Testar adicionar item à sacola
  const reserveBtn = page.locator(".tile-reserve-btn").first();
  await reserveBtn.click();
  await page.waitForTimeout(200);
  const bagCount = await page.locator("#nav-bag-badge").textContent();
  assert.equal(bagCount?.trim(), "1", `[${label}] Sacola deve atualizar para 1 após reservar look`);

  // Testar Quick-View modal
  await page.locator(".open-modal-trigger").first().click();
  await page.waitForTimeout(150);
  const modalVisible = await page.locator("#quickview-modal").evaluate((el) => !el.classList.contains("hidden"));
  assert.equal(modalVisible, true, `[${label}] Modal Quick-View deve abrir ao clicar na imagem`);
  await page.locator("#close-modal-btn").click();

  // Testar menu hambúrguer no mobile
  if (viewport.width < 768) {
    const menuBtn = page.locator("#mobile-menu-btn");
    await menuBtn.click();
    assert.equal(await menuBtn.getAttribute("aria-expanded"), "true", `[${label}] Menu mobile deve atualizar aria-expanded="true"`);
    await menuBtn.click();
    assert.equal(await menuBtn.getAttribute("aria-expanded"), "false", `[${label}] Menu mobile deve atualizar aria-expanded="false"`);
  }

  // 7. Zero overflow horizontal após interações
  const overflowAfter = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflowAfter, false, `[${label}] Overflow horizontal detectado após interações`);

  assert.equal(consoleErrors.length, 0, `[${label}] Erros de console: ${consoleErrors.join(" | ")}`);
  assert.equal(pageErrors.length, 0, `[${label}] Erros de página: ${pageErrors.join(" | ")}`);

  await context.close();
}

async function runHarness() {
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch({ headless: true });

  try {
    const matrix = [
      { route: "/", viewport: { width: 1440, height: 900 }, label: "Desktop Home" },
      { route: "/", viewport: { width: 390, height: 844 }, label: "Mobile Home" },
      { route: "/catalogo", viewport: { width: 1440, height: 900 }, label: "Desktop Catalogo" },
      { route: "/catalogo", viewport: { width: 390, height: 844 }, label: "Mobile Catalogo" }
    ];

    for (const item of matrix) {
      console.log(`Testando ${item.label} (${item.viewport.width}x${item.viewport.height})...`);
      await validatePage({ browser, baseUrl, ...item });
      console.log(`✓ ${item.label} aprovado`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

runHarness();
