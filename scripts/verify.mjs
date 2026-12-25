import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'http://127.0.0.1:4173/barbearia-santos/'
const ARTIFACTS = '/opt/cursor/artifacts'
fs.mkdirSync(ARTIFACTS, { recursive: true })

const FAKE_NAMES = ['João Pedro Almeida', 'Lucas Ferreira', 'Marcos Vinícius', 'Rafael Costa', 'Modo demonstração']

function attachCollectors(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => bucket.pageErrors.push(String(err)))
}

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflow: doc.scrollWidth > doc.clientWidth + 1,
    }
  })
}

async function shot(page, name) {
  const file = path.join(ARTIFACTS, name)
  await page.screenshot({ path: file, fullPage: false })
  return file
}

async function assertNoFakePeople(page) {
  const body = await page.locator('body').innerText()
  for (const name of FAKE_NAMES) {
    if (body.includes(name)) throw new Error(`Fake demo content still visible: ${name}`)
  }
}

async function storedCounts(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('barbearia-santos:v1')
    const state = raw ? JSON.parse(raw) : null
    return {
      clients: state?.clients?.length ?? -1,
      appointments: state?.appointments?.length ?? -1,
      comandas: state?.comandas?.length ?? -1,
      demo: state?.demo ?? null,
      shopWhatsapp: state?.shop?.whatsapp ?? null,
      barberPhone: state?.barbers?.[0]?.phone ?? null,
    }
  })
}

async function runViewport(browser, viewport, label) {
  const context = await browser.newContext({ viewport, locale: 'pt-BR' })
  const page = await context.newPage()
  const bucket = { consoleErrors: [], pageErrors: [] }
  attachCollectors(page, bucket)

  await page.goto(`${BASE}#/`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Hoje' }).waitFor({ timeout: 15000 })
  await page.getByText('Sua agenda está pronta').waitFor()
  await page.getByRole('button', { name: 'Agendar primeiro cliente' }).waitFor()
  await assertNoFakePeople(page)
  const initial = await storedCounts(page)
  if (initial.clients !== 0 || initial.appointments !== 0 || initial.comandas !== 0 || initial.demo !== false) {
    throw new Error(`${label} did not start clean: ${JSON.stringify(initial)}`)
  }
  const dashOverflow = await overflow(page)
  await shot(page, `${label}_hoje.png`)

  await page.goto(`${BASE}#/agenda`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Agenda' }).waitFor()
  await page.getByText('Nenhum horário neste dia').waitFor()
  await shot(page, `${label}_agenda.png`)

  await page.getByRole('button', { name: 'Novo', exact: true }).click()
  await page.getByRole('heading', { name: 'Novo agendamento' }).waitFor()
  await page.getByPlaceholder('Nome').fill('Cliente Verificação')
  await page.getByPlaceholder('(85) 99999-9999').fill('85988117777')
  await page.getByRole('button', { name: /Corte ·/ }).first().click()
  const slot = page.locator('button.tabular').filter({ hasText: /^\d{2}:\d{2}$/ }).first()
  await slot.waitFor({ timeout: 8000 })
  await slot.click()
  await page.getByRole('button', { name: 'Confirmar horário' }).click()
  await page.getByText('Cliente Verificação').first().waitFor({ timeout: 8000 })

  await page.goto(`${BASE}#/caixa`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Caixa' }).waitFor()
  await page.getByText('Caixa zerado').waitFor()
  await shot(page, `${label}_caixa.png`)
  await page.getByRole('button', { name: 'Abrir primeira comanda' }).click()
  await page.getByText('Pagamento dividido').waitFor()
  await page.getByRole('button', { name: '+ Barba' }).first().click()
  await page.getByRole('button', { name: '+ Sobrancelha' }).first().click()
  await page.getByRole('button', { name: 'PIX' }).click()
  await page.getByPlaceholder('0,00').first().fill('20,00')
  await page.getByRole('button', { name: 'Adicionar parcela' }).click()
  await page.getByRole('button', { name: 'Dinheiro' }).click()
  await page.getByPlaceholder('0,00').first().fill('25,00')
  await page.getByPlaceholder('0,00').nth(1).fill('30,00')
  await page.getByRole('button', { name: 'Adicionar parcela' }).click()
  await page.getByRole('button', { name: 'Fechar comanda' }).click()
  await page.getByText('Status: Fechada').waitFor({ timeout: 8000 })
  await shot(page, `${label}_comanda_fechada.png`)

  await page.goto(`${BASE}#/financeiro`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Financeiro' }).waitFor()
  await shot(page, `${label}_financeiro.png`)

  await page.goto(`${BASE}#/clientes`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Clientes' }).waitFor()
  await page.getByPlaceholder('Nome', { exact: true }).fill('Cliente Cadastro')
  await page.getByPlaceholder('WhatsApp', { exact: true }).fill('85988115555')
  await page.getByRole('button', { name: 'Cadastrar cliente' }).click()
  await page.getByText('Cliente Cadastro').waitFor()
  await shot(page, `${label}_clientes.png`)

  await page.goto(`${BASE}#/clube`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Clube do Corte' }).waitFor()
  await page.getByText('Nenhum assinante ainda').waitFor()
  await shot(page, `${label}_clube.png`)

  await page.goto(`${BASE}#/configuracoes`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Configurações' }).waitFor()
  await page.getByText('Backup JSON').waitFor()
  await assertNoFakePeople(page)
  await shot(page, `${label}_config.png`)

  await page.goto(`${BASE}#/agendar`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Agendar horário' }).waitFor()
  await shot(page, `${label}_agendar.png`)
  await page.getByRole('button', { name: /^Corte/ }).first().click()
  await page.getByRole('button', { name: 'Escolher barbeiro' }).click()
  await page.getByRole('button', { name: 'Ver horários' }).click()
  const publicSlot = page.locator('button.tabular').filter({ hasText: /^\d{2}:\d{2}$/ }).first()
  await publicSlot.waitFor({ timeout: 8000 })
  await publicSlot.click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByLabel('Nome').fill('Cliente Online')
  await page.getByLabel('WhatsApp').fill('85988116666')
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click()
  await page.getByRole('heading', { name: 'Horário confirmado' }).waitFor({ timeout: 8000 })
  await shot(page, `${label}_agendar_ok.png`)

  const finalOverflow = await overflow(page)
  await context.close()
  return { label, bucket, dashOverflow, finalOverflow, initial }
}

const browser = await chromium.launch({ headless: true })
try {
  const mobile = await runViewport(browser, { width: 390, height: 844 }, 'mobile')
  const desktop = await runViewport(browser, { width: 1280, height: 800 }, 'desktop')
  const report = { mobile, desktop }
  fs.writeFileSync(path.join(ARTIFACTS, 'verify_report.json'), JSON.stringify(report, null, 2))
  const problems = []
  for (const result of [mobile, desktop]) {
    if (result.bucket.consoleErrors.length) problems.push(`${result.label} console: ${result.bucket.consoleErrors.join(' | ')}`)
    if (result.bucket.pageErrors.length) problems.push(`${result.label} exceptions: ${result.bucket.pageErrors.join(' | ')}`)
  }
  if (mobile.dashOverflow.overflow || mobile.finalOverflow.overflow) {
    problems.push(`mobile overflow ${JSON.stringify({ dash: mobile.dashOverflow, final: mobile.finalOverflow })}`)
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log('verification ok')
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
