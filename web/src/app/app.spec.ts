import { LayoutService } from './core/layout.service';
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
    expect(tela.nativeElement.textContent).not.toContain('triagem, não um diagnóstico'); // o aviso fica junto da resposta da IA
  });

  it('com sessão: topo com nome, Início, Registrar, Focos e Sair; barra com os três; rodapé com Como funciona e Privacidade', async () => {
    TestBed.inject(AcessoService).entrar({ token: 't', email: 'demo@example.com', expira_em: '2999-01-01T00:00:00+00:00' });
    const tela = TestBed.createComponent(App);
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/health')).flush({ modelo_dummy: false });
    await tela.whenStable();
    const el = tela.nativeElement as HTMLElement;
    const textos = (seletor: string) => [...el.querySelectorAll(seletor)].map((x) => x.textContent!.trim());
    expect(textos('header .marca')).toEqual(['FitoRonda']);
    expect(textos('header nav a, header nav button')).toEqual(['Início', 'Registrar', 'Focos', 'Sair']);
    expect(textos('nav.barra a')).toEqual(['Início', 'Registrar', 'Focos']);
    expect(textos('footer a')).toEqual(['Como funciona', 'Privacidade']);
    expect([...el.querySelectorAll('footer p')].length).toBe(0);
    // Cada destino uma vez por faixa da tela: nada de "Como funciona" no topo.
    expect(textos('header a')).not.toContain('Como funciona');
  });

  it('sem sessão: o topo tem só o nome, que leva ao login; sem barra de baixo', async () => {
    const tela = TestBed.createComponent(App);
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/health')).flush({ modelo_dummy: false });
    await tela.whenStable();
    const el = tela.nativeElement as HTMLElement;
    const topo = [...el.querySelectorAll('header a, header button')];
    expect(topo.map((x) => x.textContent!.trim())).toEqual(['FitoRonda']);
    expect(topo[0].getAttribute('href')).toBe('/');
    expect(el.querySelector('nav.barra')).toBeNull();
    expect([...el.querySelectorAll('footer a')].map((a) => a.textContent!.trim())).toEqual(['Como funciona', 'Privacidade']);
  });

  it('nos passos de Registrar: a marca continua no topo e pede confirmação; sem rodapé, barra nem botão de dúvida', async () => {
    TestBed.inject(AcessoService).entrar({ token: 't', email: 'demo@example.com', expira_em: '2999-01-01T00:00:00+00:00' });
    const tela = TestBed.createComponent(App);
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/health')).flush({ modelo_dummy: false });
    await tela.whenStable();
    const el = tela.nativeElement as HTMLElement;
    expect(el.querySelector('a.flutuante')!.getAttribute('aria-label')).toBe('Tirar uma dúvida');
    const layout = TestBed.inject(LayoutService);
    layout.emPassos.set(true);
    await tela.whenStable();
    const marca = el.querySelector<HTMLButtonElement>('header button.marca')!;
    expect(marca.textContent!.trim()).toBe('FitoRonda');
    for (const s of ['footer', 'nav.barra', 'a.flutuante']) expect(el.querySelector(s)).toBeNull();
    marca.click();
    expect(layout.pedidoCancelar()).toBe(true);
  });
});
