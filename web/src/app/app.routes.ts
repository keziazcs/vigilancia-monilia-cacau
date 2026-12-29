import { Routes } from '@angular/router';
import { soComSessao, soSemSessao } from './core/acesso.service';

const entrar = () => import('./paginas/entrar/entrar').then((m) => m.Entrar);

export const routes: Routes = [
  // Primeira tela de quem não entrou; com sessão aberta, leva a /inicio.
  { path: '', pathMatch: 'full', canActivate: [soSemSessao], loadComponent: entrar },
  { path: 'entrar', title: 'Entrar', canActivate: [soSemSessao], loadComponent: entrar },
  {
    path: 'inicio',
    canActivate: [soComSessao],
    title: 'Início',
    loadComponent: () => import('./paginas/inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'registrar',
    canActivate: [soComSessao],
    title: 'Registrar suspeita',
    loadComponent: () => import('./paginas/suspeita/suspeita').then((m) => m.Suspeita),
  },
  {
    path: 'focos',
    canActivate: [soComSessao],
    title: 'Focos',
    loadComponent: () => import('./paginas/focos/focos').then((m) => m.Focos),
  },
  {
    path: 'duvidas',
    canActivate: [soComSessao],
    title: 'Dúvidas',
    loadComponent: () => import('./paginas/duvidas/duvidas').then((m) => m.Duvidas),
  },
  {
    path: 'acesso',
    title: 'Conta e senha',
    loadComponent: () => import('./paginas/acesso/acesso').then((m) => m.Acesso),
  },
  {
    path: 'sobre',
    title: 'Como funciona',
    loadComponent: () => import('./paginas/sobre/sobre').then((m) => m.Sobre),
  },
  {
    path: 'privacidade',
    title: 'Privacidade',
    loadComponent: () => import('./paginas/privacidade/privacidade').then((m) => m.Privacidade),
  },
  { path: '**', redirectTo: '' },
];
