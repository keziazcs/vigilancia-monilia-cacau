import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AcessoService } from './core/acesso.service';

describe('App', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  });

  it('avisa quando a API está com o modelo de demonstração', async () => {
    const tela = TestBed.createComponent(App);
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/health')).flush({ modelo_dummy: true });
    await tela.whenStable();
    expect(tela.nativeElement.textContent).toContain('Modo de demonstração');
    expect(tela.nativeElement.textContent).toContain('triagem, não um diagnóstico');
  });

  it('com sessão, o menu traz Início, Registrar, Focos, Como funciona e Sair; o rodapé traz Privacidade', async () => {
    TestBed.inject(AcessoService).entrar({ token: 't', email: 'demo@example.com', expira_em: '2999-01-01T00:00:00+00:00' });
    const tela = TestBed.createComponent(App);
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/health')).flush({ modelo_dummy: false });
    await tela.whenStable();
    const el = tela.nativeElement as HTMLElement;
    const menu = [...el.querySelectorAll('nav a, nav button')].map((x) => x.textContent!.trim());
    expect(menu).toEqual(['Início', 'Registrar', 'Focos', 'Como funciona', 'Sair']);
    expect(el.querySelector('footer a[href="/privacidade"]')).not.toBeNull();
  });
});
