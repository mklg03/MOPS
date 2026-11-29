
import { Routes } from '@angular/router';
import { Layout } from './layout/layout';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      {
        path: 'inicio',
        loadComponent: () => import('./features/inicio/inicio').then(m => m.Inicio)
      },
      {
        path: 'explorar',
        loadComponent: () => import('./features/explorar/explorar').then(m => m.Explorar)
      },
      {
        path: 'obra/:id',
        loadComponent: () => import('./features/detalle-obra/detalle-obra').then(m => m.DetalleObra)
      },
      {
        path: 'publicar',
        loadComponent: () => import('./features/publicar/publicar').then(m => m.Publicar)
      },
      {
        path: 'perfil',
        loadComponent: () => import('./features/perfil/perfil').then(m => m.Perfil)
      },
      {
        path: 'mis-obras',
        loadComponent: () => import('./features/mis-obras/mis-obras').then(m => m.MisObras)
      },
      {
        path: 'colecciones',
        loadComponent: () => import('./features/colecciones/colecciones').then(m => m.Colecciones)
      },
      {
        path: 'descargas',
        loadComponent: () => import('./features/descargas/descargas').then(m => m.Descargas)
      },
      {
        path: 'analitica',
        loadComponent: () => import('./features/analitica/analitica').then(m => m.Analitica)
      },
      {
        path: 'tokens',
        loadComponent: () => import('./features/tokens/tokens').then(m => m.Tokens)
      },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' }
    ]
  },
  {
    path: 'sesion',
    loadComponent: () => import('./features/sesion/sesion').then(m => m.Sesion)
  },
  { path: '**', redirectTo: 'inicio' }
];
