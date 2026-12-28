import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AreaFila, Fila, Ocorrencia } from '../../core/modelos';
import { Inicio } from './inicio';

const area = (m: Partial<AreaFila> = {}): AreaFila => ({
  chave: '-14.79,-39.05', municipio: 'Ilhéus', lat: null, lon: null, simulado: false, posicao: 1, pontos: 6,
  motivos: [{ texto: 'Pó branco ou creme visto no fruto', pontos: 4 }], esperando_desde: '2026-12-20T12:00:00+00:00',
  registros: ['1', '2'], ...m,
});
const fila = (m: Partial<Fila> = {}): Fila => ({ a_verificar: [], em_andamento: [], criterios: [], raio_km: 10, janela_dias: 30, ...m });
const oc = (id: string, m: Partial<Ocorrencia> = {}): Ocorrencia => ({
  id, criado_em: '2026-12-20T10:00:00+00:00', atualizado_em: '2026-12-20T10:00:00+00:00', municipio: 'Ilhéus', lat: null,
  lon: null, resultado: 'incerto', confianca: 0.5, prob_monilia: null, sinais: [], versao_modelo: 't', modelo_dummy: false,
  status: 'nova', simulado: false, ...m,
});

describe('Início', () => {
  let http: HttpTestingController;
  let tela: ComponentFixture<Inicio>;

  async function responder(registros: Ocorrencia[] | null, f: Fila | null) {
    const lista = http.expectOne((r) => r.url.endsWith('/api/ocorrencias') && r.method === 'GET');
    const pedidoFila = http.expectOne((r) => r.url.endsWith('/api/ocorrencias/fila'));
    if (registros && f) {
      lista.flush({ itens: registros, total: registros.length });
      pedidoFila.flush(f);
    } else {
      lista.flush(null, { status: 500, statusText: 'Erro' });
      pedidoFila.flush(null, { status: 500, statusText: 'Erro' });
    }
    await tela.whenStable();
    tela.detectChanges();
  }

  async function abrir(registros: Ocorrencia[] | null, f: Fila | null) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(Inicio);
    await responder(registros, f);
    return tela.nativeElement as HTMLElement;
  }

  const texto = (el: HTMLElement) => el.textContent!.replace(/\s+/g, ' ').trim();

  it('mostra só a primeira área, com motivo curto, resumo do resto e Registrar suspeita', async () => {
    const registros = [oc('1', { sinais: ['mancha_oleosa', 'po_branco_creme'] }), oc('2'), oc('3', { municipio: 'Uruçuca' })];
    const el = await abrir(
      registros,
      fila({
        a_verificar: [area(), area({ chave: 'b', municipio: 'Uruçuca', posicao: 2, registros: ['3'] })],
        em_andamento: [area({ chave: 'c', municipio: 'Itabuna', posicao: null, registros: [] })],
      }),
    );
    expect(el.querySelector('.comece')).toBeNull();
    expect(texto(el.querySelector('h1')!)).toBe('2 áreas esperam verificação');
    expect(texto(el.querySelector('.situacao')!)).toBe('1 em verificação.');
    // Ordem: título, situação, Registrar suspeita, Verificar primeiro.
    const ordem = [...el.querySelectorAll<HTMLElement>('h1, .situacao, .botao.principal, .primeira-area h2')].map((x) => texto(x));
    expect(ordem).toEqual(['2 áreas esperam verificação', '1 em verificação.', 'Registrar suspeita', 'Verificar primeiro']);
    expect(texto(el.querySelector('.primeira-area h3.cidade')!)).toBe('Ilhéus');
    expect(texto(el)).toContain('Pó branco e mancha oleosa');
    expect(texto(el)).toContain('Espera há');
    expect(texto(el)).not.toContain('Uruçuca');
    const outras = [...el.querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent!.includes('Ver a outra área'))!;
    expect(outras.getAttribute('href')).toBe('/focos');
    expect(el.querySelector<HTMLAnchorElement>('a[href="/focos?area=-14.79,-39.05"]')).not.toBeNull();
    expect(el.querySelectorAll('.botao.principal').length).toBe(1);
    expect(el.querySelector('.botao.principal')!.textContent).toContain('Registrar suspeita');
    expect(texto(el)).toContain('sem validação em campo');
  });

  it('com localização, "Abrir rota" leva ao Google Maps em outra aba', async () => {
    const el = await abrir([oc('1')], fila({ a_verificar: [area({ lat: -14.79, lon: -39.05, registros: ['1'] })] }));
    const rota = [...el.querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent!.includes('Abrir rota'))!;
    expect(rota.href).toBe('https://www.google.com/maps/dir/?api=1&destination=-14.79,-39.05');
    expect(rota.target).toBe('_blank');
    expect(texto(el)).toContain('cerca de 1 km');
  });

  it('"Vou verificar esta área" muda só os registros novos e "Desfazer" volta só esses', async () => {
    const registros = [oc('1'), oc('2', { status: 'comunicada_adab' })];
    const el = await abrir(registros, fila({ a_verificar: [area()] }));
    el.querySelector<HTMLButtonElement>('.botao.escuro')!.click();
    const patch = http.expectOne((r) => r.method === 'PATCH');
    expect(patch.request.url).toMatch(/\/api\/ocorrencias\/1$/);
    expect(patch.request.body).toEqual({ status: 'em_verificacao' });
    patch.flush(oc('1', { status: 'em_verificacao' }));
    await tela.whenStable();
    await responder([oc('1', { status: 'em_verificacao' }), registros[1]], fila({ em_andamento: [area({ posicao: null })] }));
    expect(texto(el)).toContain('Ilhéus está em verificação');
    expect(texto(el)).toContain('Limpe botas e equipamentos antes de sair');
    await new Promise((r) => setTimeout(r)); // termina a recarga e libera o botão
    tela.detectChanges();

    [...el.querySelectorAll('button')].find((b) => b.textContent!.includes('Desfazer'))!.click();
    const volta = http.expectOne((r) => r.method === 'PATCH');
    expect(volta.request.url).toMatch(/\/api\/ocorrencias\/1$/);
    expect(volta.request.body).toEqual({ status: 'nova' });
    volta.flush(oc('1'));
    await tela.whenStable();
    await responder(registros, fila({ a_verificar: [area()] }));
    expect(texto(el)).not.toContain('está em verificação');
    http.verify();
  });

  it('se a mudança falha, recarrega a fila e mostra o erro', async () => {
    const el = await abrir([oc('1'), oc('2')], fila({ a_verificar: [area()] }));
    el.querySelector<HTMLButtonElement>('.botao.escuro')!.click();
    http.expectOne((r) => r.method === 'PATCH').flush({ detail: 'Registro não encontrado.' }, { status: 404, statusText: 'x' });
    await tela.whenStable();
    await responder([oc('1'), oc('2')], fila({ a_verificar: [area()] }));
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('Registro não encontrado.');
    expect(texto(el)).not.toContain('está em verificação');
  });

  it('sem registros, diz no título e mantém o convite para registrar', async () => {
    const el = await abrir([], fila());
    expect(texto(el.querySelector('h1')!)).toBe('Nenhuma suspeita registrada');
    expect(el.querySelector('.primeira-area')).toBeNull();
    expect(el.querySelector('a[href="/registrar"]')!.textContent).toContain('Registrar suspeita');
  });

  it('em erro, mostra o motivo e oferece tentar de novo', async () => {
    const el = await abrir(null, null);
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('Algo deu errado');
    expect([...el.querySelectorAll('button')].some((b) => b.textContent!.includes('Tentar de novo'))).toBe(true);
    expect(el.querySelector('a[href="/registrar"]')).not.toBeNull();
  });

  it('com tudo simulado, diz "Exemplos simulados." na linha da situação, sem etiqueta', async () => {
    const el = await abrir([oc('1', { simulado: true })], fila({ a_verificar: [area({ simulado: true, registros: ['1'] })] }));
    expect(texto(el.querySelector('h1')!)).toBe('1 área espera verificação');
    expect(texto(el.querySelector('.situacao')!)).toBe('Exemplos simulados.');
    expect(el.querySelector('.etiqueta')).toBeNull();
    expect([...el.querySelectorAll('a')].some((a) => a.textContent!.includes('Ver as outras'))).toBe(false);
  });

  it('com mistura de real e simulado, a etiqueta vai na área e a linha da situação não fala em simulação', async () => {
    const el = await abrir(
      [oc('1', { simulado: true }), oc('2')],
      fila({ a_verificar: [area({ simulado: true, registros: ['1'] }), area({ chave: 'b', posicao: 2, registros: ['2'] })] }),
    );
    expect(texto(el.querySelector('.primeira-area .etiqueta')!)).toBe('Simulado');
    expect(el.querySelector('.situacao')).toBeNull();
    expect(texto(el)).toContain('Ver a outra área');
  });

  it('área registrada hoje diz "Registrada hoje." e município em minúsculas aparece com inicial maiúscula', async () => {
    const agora = new Date().toISOString();
    const el = await abrir(
      [oc('1', { municipio: 'santa cruz da vitória', criado_em: agora })],
      fila({ a_verificar: [area({ municipio: 'santa cruz da vitória', esperando_desde: agora, registros: ['1'] })] }),
    );
    expect(texto(el.querySelector('.primeira-area h3.cidade')!)).toBe('Santa Cruz da Vitória');
    expect(texto(el)).toContain('Registrada hoje.');
    expect(texto(el)).not.toContain('Espera hoje');
  });

  it('com nenhuma área esperando e algumas em verificação, trata o zero no título', async () => {
    const el = await abrir([oc('1', { status: 'em_verificacao' })], fila({ em_andamento: [area({ posicao: null, registros: ['1'] })] }));
    expect(texto(el.querySelector('h1')!)).toBe('Nenhuma área espera verificação');
    expect(texto(el.querySelector('.situacao')!)).toBe('1 em verificação.');
  });
});
