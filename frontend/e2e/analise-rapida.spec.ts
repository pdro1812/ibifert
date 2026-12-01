import { test, expect, type Page } from '@playwright/test';

/**
 * ALT-009: "Análise Rápida" — a Calculadora Completa dentro do painel do
 * produtor, com o vínculo opcional a um talhão. A calculadora pública (`/`)
 * continua para visitantes; produtor logado que abre `/` vai para
 * `/analise-rapida`. API e IBGE simulados.
 */

type Papel = 'PRODUTOR' | 'ADMIN' | null;

const USUARIO = { id: 'u1', nome: 'Ana', email: 'ana@exemplo.test', cidade: 'Concórdia', estado: 'SC' };

const PROPRIEDADES = [
  {
    id: 'f1', nome: 'Fazenda Boa Vista', municipio: 'Concórdia', uf: 'SC',
    talhoes: [{ id: 't1', nome: 'Talhão Norte' }, { id: 't2', nome: 'Talhão Sul' }],
  },
  { id: 'f2', nome: 'Sítio Novo', municipio: 'Concórdia', uf: 'SC', talhoes: [] },
];

const RESULTADO_CALAGEM = {
  sucesso: true,
  id: 'calculo-123',
  resultado: { aplicar_calcario: true, NC_final: 2.9, NC_ajustada: 3.22, metodo_calc_roteado: 'SMP', alertas: [] },
};

const RESULTADO_ADUBACAO = {
  resultado: {
    classificacao_solo: { argila_classe: '2', mo_classe: 'medio', ctc_classe: 'medio', p_classe: 'medio', k_classe: 'alto' },
    recomendacao: {
      n: { dose_total_kg_ha: 40, tipo: 'Base' },
      p2o5: { dose_total_kg_ha: 90, tipo_adubacao: 'Manutenção' },
      k2o: { dose_total_kg_ha: 60, k2o_semeadura_kg_ha: 60, k2o_complementar_kg_ha: 0, tipo_adubacao: 'Manutenção' },
    },
    alertas: [],
  },
};

async function prepararApis(page: Page, papel: Papel) {
  const salvos = { calagem: [] as Array<{ url: string; corpo: Record<string, unknown> }>, adubacao: [] as Array<Record<string, unknown>> };

  await page.route('https://servicodados.ibge.gov.br/**', (route) =>
    route.fulfill({ json: [{ id: 1, nome: 'Ibirubá' }, { id: 2, nome: 'Concórdia' }] })
  );
  await page.route('**/api/auth/me', (route) =>
    papel
      ? route.fulfill({ json: { usuario: { ...USUARIO, role: papel } } })
      : route.fulfill({ status: 401, json: { erro: 'sem sessão' } })
  );
  await page.route('**/api/auth/login', (route) => route.fulfill({ json: { usuario: { ...USUARIO, role: 'PRODUTOR' } } }));
  await page.route('**/api/fazendas', (route) => route.fulfill({ json: PROPRIEDADES }));
  await page.route('**/api/analises/calcular', (route) => route.fulfill({ json: RESULTADO_CALAGEM }));
  await page.route('**/api/adubacao/calcular', (route) => route.fulfill({ json: RESULTADO_ADUBACAO }));
  await page.route('**/api/analises/*/salvar', (route, request) => {
    salvos.calagem.push({ url: request.url(), corpo: request.postDataJSON() });
    return route.fulfill({ status: 201, json: { sucesso: true, id: 'calculo-123' } });
  });
  await page.route('**/api/adubacao/salvar', (route, request) => {
    salvos.adubacao.push(request.postDataJSON());
    return route.fulfill({ status: 201, json: { message: 'ok', data: {} } });
  });
  return salvos;
}

async function calcularExemplo(page: Page, exemplo: RegExp, botao: RegExp) {
  await page.getByRole('button', { name: exemplo }).click();
  await page.locator('label', { hasText: 'Li e concordo' }).locator('input[type="checkbox"]').check();
  await page.getByRole('button', { name: botao }).click();
}

test.describe('Análise Rápida (ALT-009)', () => {
  test('produtor logado que abre "/" vai para /analise-rapida, com item na barra lateral e no topo', async ({ page }) => {
    await prepararApis(page, 'PRODUTOR');
    await page.goto('/');

    await expect(page).toHaveURL(/\/analise-rapida$/);
    await expect(page.getByRole('heading', { name: 'Análise Rápida' })).toBeVisible();
    await expect(page.locator('aside').getByRole('link', { name: 'Análise Rápida' })).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('header').getByRole('link', { name: 'Análise Rápida' })).toBeVisible();
    await expect(page.locator('header').getByRole('link', { name: 'Calculadora', exact: true })).toHaveCount(0);

    // /calculadora-completa segue a mesma regra
    await page.goto('/calculadora-completa');
    await expect(page).toHaveURL(/\/analise-rapida$/);
  });

  test('visitante continua na calculadora pública e não acessa /analise-rapida', async ({ page }) => {
    await prepararApis(page, null);
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Calculadora Completa' })).toBeVisible();
    await expect(page.getByTestId('seletor-talhao')).toHaveCount(0);
    await expect(page.locator('header').getByRole('link', { name: 'Calculadora', exact: true })).toBeVisible();

    await page.goto('/analise-rapida');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('admin logado continua na calculadora pública', async ({ page }) => {
    await prepararApis(page, 'ADMIN');
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Calculadora Completa' })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('seletor-talhao')).toHaveCount(0);
  });

  test('Calagem + Adubação: os dois são salvos no talhão escolhido', async ({ page }) => {
    const salvos = await prepararApis(page, 'PRODUTOR');
    await page.goto('/analise-rapida');

    const talhao = page.getByLabel('Talhão');
    await expect(talhao).toBeDisabled();
    await page.getByLabel('Propriedade').selectOption('f1');
    await talhao.selectOption('t2');

    await calcularExemplo(page, /Calagem e Adubação 1/, /^Calcular Calagem \+ Adubação/);
    await expect(page.getByText('3.22')).toBeVisible();
    await expect(page.getByTestId('selo-temporario')).toHaveCount(2);

    await page.getByRole('button', { name: /Salvar no histórico/ }).first().click();
    await expect(page.getByTestId('selo-salvo')).toHaveCount(1);
    await page.getByRole('button', { name: /Salvar no histórico/ }).click();
    await expect(page.getByTestId('selo-salvo')).toHaveCount(2);

    expect(salvos.calagem).toHaveLength(1);
    expect(salvos.calagem[0].url).toContain('/api/analises/calculo-123/salvar');
    expect(salvos.calagem[0].corpo).toMatchObject({ talhao_id: 't2' });
    expect(salvos.adubacao).toHaveLength(1);
    expect(salvos.adubacao[0].dadosForm).toMatchObject({ talhao_id: 't2', cultura: 'trigo' });
  });

  test('sem talhão escolhido, salva sem vínculo; trocar a propriedade limpa o talhão', async ({ page }) => {
    const salvos = await prepararApis(page, 'PRODUTOR');
    await page.goto('/analise-rapida');

    await page.getByLabel('Propriedade').selectOption('f1');
    await page.getByLabel('Talhão').selectOption('t1');
    await page.getByLabel('Propriedade').selectOption('f2');
    await expect(page.getByLabel('Talhão')).toHaveValue('');
    await expect(page.getByLabel('Talhão')).toBeDisabled();

    await calcularExemplo(page, /Calagem 1 — Convencional/, /^Calcular Calagem/);
    await page.getByRole('button', { name: /Salvar no histórico/ }).click();
    await expect(page.getByTestId('selo-salvo')).toBeVisible();
    expect(salvos.calagem[0].corpo).not.toHaveProperty('talhao_id');
  });

  test('cálculo feito sem login e salvo após o login aparece na Análise Rápida', async ({ page }) => {
    const salvos = await prepararApis(page, null);
    await page.goto('/');
    await calcularExemplo(page, /Calagem 1 — Convencional/, /^Calcular Calagem/);
    await expect(page.getByText('3.22')).toBeVisible();
    await page.getByRole('button', { name: /Salvar no histórico/ }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.locator('[name="email"]').fill('ana@exemplo.test');
    await page.locator('[name="senha"]').fill('senha-de-teste');
    await page.getByRole('button', { name: /Entrar na Plataforma/ }).click();

    // A pendência volta para "/" com o resultado no state; o redirecionamento
    // para /analise-rapida não pode perdê-lo.
    await expect(page).toHaveURL(/\/analise-rapida$/);
    await expect(page.getByText('3.22')).toBeVisible();
    await expect(page.getByTestId('selo-salvo')).toBeVisible();
    expect(salvos.calagem).toHaveLength(1);
  });
});
