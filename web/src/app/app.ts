import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AcessoService } from './core/acesso.service';
import { ApiService } from './core/api.service';
import { ServidorService } from './core/servidor.service';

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

  constructor() {
    this.servidor.verificar();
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
