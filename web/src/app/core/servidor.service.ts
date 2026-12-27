import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Saude } from './modelos';

/** Acorda a API assim que o app abre e informa se ela está pronta. */
@Injectable({ providedIn: 'root' })
export class ServidorService {
  private readonly api = inject(ApiService);
  readonly estado = signal<'verificando' | 'acordando' | 'pronto' | 'fora'>('verificando');
  readonly saude = signal<Saude | null>(null);

  async verificar(): Promise<void> {
    this.estado.set('verificando');
    const aviso = setTimeout(() => this.estado.set('acordando'), 3000);
    try {
      this.saude.set(await this.api.saude());
      this.estado.set('pronto');
    } catch {
      this.estado.set('fora');
    } finally {
      clearTimeout(aviso);
    }
  }
}
