import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';
import { NOME_APP } from './textos';
import { TituloComNome } from './titulo';

describe('Nome do app', () => {
  it('o <title> estático do index.html é igual a NOME_APP', async () => {
    // O teste roda no Node a partir de web/. O index.html não passa pelo Angular, por isso a conferência.
    // Import montado em tempo de execução: o projeto não traz os tipos do Node, e só este teste precisa dele.
    const fs: { readFileSync(caminho: string, codificacao: string): string } = await import(/* @vite-ignore */ 'node:' + 'fs');
    const html = fs.readFileSync('src/index.html', 'utf-8');
    expect(html.match(/<title>(.*?)<\/title>/)?.[1]).toBe(NOME_APP);
  });

  it('o título da aba junta a página e o nome, sem repetir o nome nas rotas', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', children: [] },
          { path: 'focos', title: 'Focos', children: [] },
        ]),
        { provide: TitleStrategy, useClass: TituloComNome },
      ],
    });
    const router = TestBed.inject(Router);
    const titulo = TestBed.inject(Title);
    await router.navigateByUrl('/focos');
    expect(titulo.getTitle()).toBe(`Focos · ${NOME_APP}`);
    await router.navigateByUrl('/');
    expect(titulo.getTitle()).toBe(NOME_APP);
  });
});
