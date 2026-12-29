import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Duvidas } from './duvidas';

describe('Dúvidas', () => {
  let tela: ComponentFixture<Duvidas>;
  let http: HttpTestingController;
  const el = () => tela.nativeElement as HTMLElement;
  const fontes = [{ indice: 1, arquivo: 'a.md', titulo: 'Cartilha', url: 'https://exemplo.gov.br', trecho: '# Avise a Adab.', score: 1 }];

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(Duvidas);
    await tela.whenStable();
  });

  const tocarNaPrimeira = () => el().querySelector<HTMLButtonElement>('.sugestoes button')!.click();

  it('pergunta pronta envia ao tocar, sem resultado de foto, e mostra resposta e fonte', async () => {
    expect(el().querySelectorAll('.sugestoes button').length).toBe(3);
    tocarNaPrimeira();
    const pedido = http.expectOne((r) => r.url.endsWith('/api/orientacao'));
    expect(pedido.request.body).toEqual({ pergunta: 'Posso colher o fruto suspeito?', resultado_triagem: null });
    pedido.flush({ resposta: 'Não colha.', fontes, modo: 'llm:gemini' });
    await tela.whenStable();
    expect(el().textContent).toContain('Não colha.');
    expect(el().querySelector('blockquote a')!.textContent).toBe('Cartilha');
    expect(el().textContent).toContain('Pode errar: confira na fonte.');
  });

  it('sem o Gemini, mostra os trechos oficiais', async () => {
    tocarNaPrimeira();
    http.expectOne((r) => r.url.endsWith('/api/orientacao')).flush({ resposta: 'x', fontes, modo: 'extrativo' });
    await tela.whenStable();
    expect(el().textContent).toContain('Trechos dos documentos oficiais:');
    expect(el().textContent).toContain('Avise a Adab.');
  });

  it('com erro, avisa e deixa perguntar de novo', async () => {
    tocarNaPrimeira();
    http.expectOne((r) => r.url.endsWith('/api/orientacao')).flush('', { status: 500, statusText: 'erro' });
    await tela.whenStable();
    expect(el().querySelector('[role="alert"]')!.textContent!.trim()).not.toBe('');
    expect(el().querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });
});
