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
    expect(texto).toContain('Chega por e-mail, com nome, instituição e município. Esses dados são usados só para avaliar o pedido.');
    expect(texto).toContain('abre o Google Maps em outra aba com a região da área');
    expect(texto).toContain('vão para o Gemini, serviço de inteligência artificial do Google');
    expect(texto).toContain('A foto e a localização não vão.');
    for (const proibido of ['100%', 'conformidade', 'garantimos']) expect(texto).not.toContain(proibido);
  });
});
