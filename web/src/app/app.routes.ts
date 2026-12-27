import { Routes } from '@angular/router';
import { soComSessao, soSemSessao } from './core/acesso.service';

const entrar = () => import('./paginas/entrar/entrar').then((m) => m.Entrar);

export const routes: Routes = [
  // Primeira tela de quem não entrou; com sessão aberta, leva a /inicio.
  { path: '', pathMatch: 'full', title: 'Vigilância da Monilíase', canActivate: [soSemSessao], loadComponent: entrar },
  { path: 'entrar', title: 'Entrar · Vigilância da Monilíase', canActivate: [soSemSessao], loadComponent: entrar },
  {
    path: 'inicio',
    canActivate: [soComSessao],
    title: 'Início · Vigilância da Monilíase',
    loadComponent: () => import('./paginas/inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'registrar',
    canActivate: [soComSessao],
    title: 'Registrar suspeita · Vigilância da Monilíase',
    loadComponent: () => import('./paginas/suspeita/suspeita').then((m) => m.Suspeita),
  },
  {
    path: 'focos',
    canActivate: [soComSessao],
    title: 'Focos · Vigilância da Monilíase',
    loadComponent: () => import('./paginas/focos/focos').then((m) => m.Focos),
  },
  {
    path: 'sobre',
    title: 'Como funciona · Vigilância da Monilíase',
    loadComponent: () => import('./paginas/sobre/sobre').then((m) => m.Sobre),
  },
  {
    path: 'privacidade',
    title: 'Privacidade · Vigilância da Monilíase',
    loadComponent: () => import('./paginas/privacidade/privacidade').then((m) => m.Privacidade),
  },
  { path: '**', redirectTo: '' },
];
