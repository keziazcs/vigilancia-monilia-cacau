import { Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AcessoService } from '../core/acesso.service';
import { ApiService, mensagemDeErro } from '../core/api.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink],
  template: `
    <form class="login" (submit)="entrar($event, email.value, senha.value)" novalidate>
      <label for="email">E-mail</label>
      <input #email id="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required
        [attr.aria-invalid]="!!erro()" aria-describedby="login-erro" />
      <label for="senha">Senha</label>
      <input #senha id="senha" [type]="mostrar() ? 'text' : 'password'" autocomplete="current-password" autocapitalize="none"
        spellcheck="false" maxlength="128" required [attr.aria-invalid]="!!erro()" aria-describedby="login-erro" />
      <div class="abaixo-da-senha">
        <label class="marcar">
          <input #ver type="checkbox" [checked]="mostrar()" (change)="mostrar.set(ver.checked)" />
          Mostrar senha
        </label>
        @if (comAjuda()) {
          <a routerLink="/acesso">Esqueci a senha</a>
        }
      </div>
      <p id="login-erro" class="erro" role="alert">{{ erro() }}</p>
      <button type="submit" class="botao principal" [disabled]="entrando()">{{ entrando() ? 'Entrando…' : 'Entrar' }}</button>
    </form>
  `,
})
export class Login {
  private readonly api = inject(ApiService);
  private readonly acesso = inject(AcessoService);
  private readonly campoEmail = viewChild.required<ElementRef<HTMLInputElement>>('email');
  private readonly campoSenha = viewChild.required<ElementRef<HTMLInputElement>>('senha');
  /** Só na página de entrada: no meio de um registro, sair dela perderia a foto. */
  readonly comAjuda = input(false);
  readonly liberado = output<void>();
  protected readonly erro = signal('');
  protected readonly entrando = signal(false);
  protected readonly mostrar = signal(false);

  protected async entrar(evento: Event, digitado: string, senha: string): Promise<void> {
    evento.preventDefault();
    if (this.entrando()) return;
    const email = digitado.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return this.recusar('Digite o e-mail completo, como nome@exemplo.com.', this.campoEmail());
    if (!senha) return this.recusar('Digite a senha.', this.campoSenha());
    this.entrando.set(true);
    this.erro.set('');
    try {
      this.acesso.entrar(await this.api.entrar(email, senha));
      this.liberado.emit();
    } catch (e) {
      this.recusar(mensagemDeErro(e), this.campoSenha());
    } finally {
      this.entrando.set(false);
    }
  }

  private recusar(mensagem: string, campo: ElementRef<HTMLInputElement>): void {
    this.erro.set(mensagem);
    campo.nativeElement.focus();
  }
}
