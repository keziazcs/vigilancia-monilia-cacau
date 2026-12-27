import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { AcessoService, destinoSeguro } from './acesso.service';

const SESSAO = { token: 'abc', email: 'demo@example.com', expira_em: '2999-01-01T00:00:00+00:00' };

describe('Acesso', () => {
  let http: HttpTestingController;
  const url = () => TestBed.inject(Router).url;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function enviarLogin(tela: RouterTestingHarness): Promise<void> {
    const el = tela.routeNativeElement!;
    el.querySelector<HTMLInputElement>('#email')!.value = ' demo@example.com ';
    el.querySelector<HTMLInputElement>('#senha')!.value = 'senha-de-teste';
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('sem sessão, / mostra a frase do app, o formulário e os links abertos', async () => {
    const tela = await RouterTestingHarness.create('/');
    const el = tela.routeNativeElement!;
    expect(url()).toBe('/');
    expect(el.querySelector('h1')!.textContent).toContain('saiba qual área verificar primeiro');
    expect(el.querySelector('#email')).not.toBeNull();
    const links = [...el.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(expect.arrayContaining(['/sobre', '/privacidade', 'mailto:keziasilvaest@gmail.com']));
  });

  it('com sessão, / e /entrar levam ao início', async () => {
    TestBed.inject(AcessoService).entrar(SESSAO);
    await RouterTestingHarness.create('/');
    expect(url()).toBe('/inicio');
    await TestBed.inject(Router).navigateByUrl('/entrar');
    expect(url()).toBe('/inicio');
  });

  it('sem sessão, leva ao login e depois à página pedida', async () => {
    const tela = await RouterTestingHarness.create('/registrar');
    expect(url()).toBe('/entrar?volta=%2Fregistrar');
    await enviarLogin(tela);
    const pedido = http.expectOne((r) => r.url.endsWith('/api/acesso/entrar'));
    expect(pedido.request.body).toEqual({ email: 'demo@example.com', senha: 'senha-de-teste' });
    pedido.flush(SESSAO);
    await vi.waitFor(() => expect(url()).toBe('/registrar'));
  });

  it('volta para a área pedida em Focos, com a consulta', async () => {
    const tela = await RouterTestingHarness.create('/focos?area=-14.79,-39.05');
    await enviarLogin(tela);
    http.expectOne((r) => r.url.endsWith('/api/acesso/entrar')).flush(SESSAO);
    await vi.waitFor(() => expect(url()).toBe('/focos?area=-14.79,-39.05'));
  });

  it('ignora destino de fora do aplicativo, vai ao início e manda a sessão nos pedidos', async () => {
    const tela = await RouterTestingHarness.create('/entrar?volta=https://exemplo.com');
    await enviarLogin(tela);
    http.expectOne((r) => r.url.endsWith('/api/acesso/entrar')).flush(SESSAO);
    await vi.waitFor(() => expect(url()).toBe('/inicio'));
    const lista = http.expectOne((r) => r.url.endsWith('/api/ocorrencias'));
    expect(lista.request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('senha errada mostra o motivo e não entra', async () => {
    const tela = await RouterTestingHarness.create('/entrar');
    await enviarLogin(tela);
    const recusa = { status: 401, statusText: 'Unauthorized' };
    http.expectOne((r) => r.url.endsWith('/api/acesso/entrar')).flush({ detail: 'E-mail ou senha incorretos.' }, recusa);
    await vi.waitFor(() => expect(tela.routeNativeElement!.textContent).toContain('E-mail ou senha incorretos.'));
    expect(TestBed.inject(AcessoService).sessao()).toBeNull();
  });
});

describe('destinoSeguro', () => {
  it('aceita só páginas do aplicativo que pedem login', () => {
    expect(destinoSeguro('/focos?area=x')).toBe('/focos?area=x');
    expect(destinoSeguro('/registrar')).toBe('/registrar');
    for (const ruim of [undefined, '', 'https://exemplo.com', '//exemplo.com', '/\\exemplo.com', '/sobre', '/focosx']) {
      expect(destinoSeguro(ruim)).toBe('/inicio');
    }
  });
});
