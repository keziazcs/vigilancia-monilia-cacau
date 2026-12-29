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

  it('sem sessão, / mostra o subtítulo (o nome fica só no cabeçalho), a frase centralizada, o formulário e o link para pedir acesso', async () => {
    const tela = await RouterTestingHarness.create('/');
    const el = tela.routeNativeElement!;
    expect(url()).toBe('/');
    expect(el.querySelector('h1')!.textContent).toContain('saiba qual área verificar primeiro');
    expect(el.querySelector('#email')).not.toBeNull();
    expect(el.textContent).not.toContain('FitoRonda');
    // Subtítulo acima da frase principal.
    const subtitulo = el.querySelector('.subtitulo-login')!;
    expect(subtitulo.textContent!.trim()).toBe('Vigilância da monilíase do cacau');
    expect(subtitulo.compareDocumentPosition(el.querySelector('h1')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(el.textContent).toContain('Primeiro acesso?');
    // Como funciona e Privacidade ficam só no rodapé: a página não repete esses destinos.
    const links = [...el.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.textContent!.trim()]);
    expect(links).toEqual([
      ['/acesso', 'Esqueci a senha'],
      ['/acesso', 'Solicitar conta'],
    ]);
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
