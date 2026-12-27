import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AreaFila, Fila, Ocorrencia } from '../../core/modelos';
import { Inicio } from './inicio';

const area = (m: Partial<AreaFila> = {}): AreaFila => ({
  chave: '-14.79,-39.05', municipio: 'Ilhéus', lat: -14.79, lon: -39.05, simulado: false, posicao: 1, pontos: 6,
  motivos: [{ texto: 'Pó branco ou creme visto no fruto', pontos: 4 }], esperando_desde: '2026-12-20T12:00:00+00:00',
  registros: ['a'], ...m,
});
const fila = (m: Partial<Fila> = {}): Fila => ({ a_verificar: [], em_andamento: [], criterios: [], raio_km: 10, janela_dias: 30, ...m });
const oc = (id: string, criado_em: string, m: Partial<Ocorrencia> = {}): Ocorrencia => ({
  id, criado_em, atualizado_em: criado_em, municipio: `Município ${id}`, lat: null, lon: null, resultado: 'incerto',
  confianca: 0.5, prob_monilia: null, sinais: [], versao_modelo: 't', modelo_dummy: false, status: 'nova', simulado: false, ...m,
});

describe('Início', () => {
  let http: HttpTestingController;

  async function abrir(registros: Ocorrencia[] | null, f: Fila | null) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(Inicio);
    const lista = http.expectOne((r) => r.url.endsWith('/api/ocorrencias'));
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
    return tela.nativeElement as HTMLElement;
  }

  it('mostra a próxima área com motivo, link para Focos, contagens reais e só 3 registros recentes', async () => {
    const registros = [
      oc('1', '2026-12-20T10:00:00+00:00'),
      oc('2', '2026-12-24T10:00:00+00:00', { simulado: true }),
      oc('3', '2026-12-22T10:00:00+00:00'),
      oc('4', '2026-12-21T10:00:00+00:00', { status: 'em_verificacao' }),
    ];
    const el = await abrir(registros, fila({ a_verificar: [area(), area({ chave: 'b', posicao: 2 })], em_andamento: [area({ chave: 'c', posicao: null })] }));
    expect(el.querySelector('.fita')!.textContent).toContain('Ilhéus');
    expect(el.textContent).toContain('Pó branco ou creme visto no fruto');
    expect(el.querySelector<HTMLAnchorElement>('a.escuro')!.getAttribute('href')).toBe('/focos?area=-14.79,-39.05');
    expect(el.querySelector('.resumo')!.textContent!.replace(/\s+/g, ' ')).toContain('2 áreas a verificar · 1 em andamento');
    const ultimos = [...el.querySelectorAll('.ultimos li .municipio')].map((m) => m.textContent!.trim());
    expect(ultimos).toEqual(['Município 2 Simulado', 'Município 3', 'Município 4']);
    expect(el.textContent).toContain('sem validação em campo');
    expect(el.querySelector('a[href="/registrar"]')).not.toBeNull();
  });

  it('sem registros, explica e mantém o convite para registrar', async () => {
    const el = await abrir([], fila());
    expect(el.textContent).toContain('Nenhuma suspeita registrada ainda');
    expect(el.querySelector('a[href="/registrar"]')!.textContent).toContain('Registrar suspeita');
    expect(el.querySelector('.ultimos')).toBeNull();
  });

  it('em erro, mostra o motivo e oferece tentar de novo', async () => {
    const el = await abrir(null, null);
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('Algo deu errado');
    expect([...el.querySelectorAll('button')].some((b) => b.textContent!.includes('Tentar de novo'))).toBe(true);
    expect(el.querySelector('a[href="/registrar"]')).not.toBeNull();
  });
});
