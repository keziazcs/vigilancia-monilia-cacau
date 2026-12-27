import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Privacidade } from './privacidade';

describe('Privacidade', () => {
  it('informa responsável, contato, prazo e o que não é guardado, sem prometer conformidade', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const tela = TestBed.createComponent(Privacidade);
    await tela.whenStable();
    const texto = (tela.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
    expect(texto).toContain('Kézia Carneiro Silva');
    expect(texto).toContain('keziasilvaest@gmail.com');
    expect(texto).toContain('12 meses');
    expect(texto).toContain('A foto não é guardada');
    expect(texto).toContain('arredondada');
    for (const proibido of ['100%', 'conformidade', 'garantimos']) expect(texto).not.toContain(proibido);
  });
});
