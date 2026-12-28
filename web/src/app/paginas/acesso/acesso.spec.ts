import { TestBed } from '@angular/core/testing';
import { CONTATO } from '../../core/textos';
import { Acesso } from './acesso';

describe('Solicitar acesso', () => {
  it('explica como pedir conta, com mailto de assunto preenchido e o endereço em texto, sem prometer prazo', async () => {
    const tela = TestBed.createComponent(Acesso);
    await tela.whenStable();
    const el = tela.nativeElement as HTMLElement;
    const texto = el.textContent!.replace(/\s+/g, ' ');
    expect(el.querySelector('h1')!.textContent).toBe('Solicitar acesso');
    expect(texto).toContain('uma por técnico');
    expect(texto).toContain('suspeitas ainda não confirmadas');
    expect(texto).toContain('nome, instituição e município');
    const botao = el.querySelector<HTMLAnchorElement>('a.botao')!;
    expect(botao.textContent!.trim()).toBe('Escrever e-mail');
    expect(botao.getAttribute('href')).toBe(`mailto:${CONTATO}?subject=Pedido%20de%20acesso%20ao%20FitoRonda`);
    expect(el.querySelector('.endereco')!.textContent).toBe(CONTATO);
    // O endereço aparece uma vez, no parágrafo; o botão leva o mesmo endereço no mailto.
    expect(texto.split(CONTATO).length - 1).toBe(1);
    expect(texto).not.toContain('Endereço:');
    for (const prazo of ['dias', 'horas', 'prazo', 'em breve']) expect(texto.toLowerCase()).not.toContain(prazo);
  });
});
