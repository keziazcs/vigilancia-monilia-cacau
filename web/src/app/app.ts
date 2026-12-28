import { Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AcessoService } from './core/acesso.service';
import { ApiService } from './core/api.service';
import { LayoutService } from './core/layout.service';
import { ServidorService } from './core/servidor.service';
import { NOME_APP } from './core/textos';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly acesso = inject(AcessoService);
  protected readonly servidor = inject(ServidorService);
  protected readonly layout = inject(LayoutService);
  protected readonly nomeApp = NOME_APP;

  private readonly topo = viewChild.required<ElementRef<HTMLElement>>('topo');

  constructor() {
    this.servidor.verificar();
    // Cabeçalho fixo só enquanto cabe em uma linha (até 52px). Com texto muito ampliado ele quebra e volta a rolar,
    // para não tomar a tela. A janela baixa fica com a regra de CSS (max-height).
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver !== 'function') return;
      const conferir = () => {
        const alto = this.topo().nativeElement.getBoundingClientRect().height > 53;
        document.documentElement.classList.toggle('topo-solto', alto);
      };
      const observador = new ResizeObserver(conferir);
      observador.observe(this.topo().nativeElement);
      destruir.onDestroy(() => observador.disconnect());
    });
  }

  protected async sair(): Promise<void> {
    const avisar = this.api.sair(); // o pedido leva a sessão, então sai antes de ela ser apagada daqui
    this.acesso.sair();
    this.router.navigateByUrl('/');
    await avisar.catch(() => undefined); // sem internet, a sessão ainda vence sozinha no servidor
  }

  protected irParaConteudo(evento: Event): void {
    evento.preventDefault(); // <base href="/"> faria o link #conteudo sair da rota atual
    document.getElementById('conteudo')?.focus();
  }
}
