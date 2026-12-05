
import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { sesionGuard } from './core/guards/sesion-guard';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    canActivate: [sesionGuard],
    canActivateChild: [sesionGuard],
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
      
       {
        path: 'peer-to-peer',
        loadComponent: () => import('./features/peer-to-peer/layout-peer/layout-peer')
        .then(m => m.LayoutPeer),
        children: [
              {
                path:'',
                pathMatch: 'full',
                loadComponent: () => import('./features/peer-to-peer/solicitudes/solicitudes')
                .then(m => m.Solicitudes)

                 },
    {
      path: 'mis-trabajos',
      loadComponent: () =>
        import('./features/peer-to-peer/mis-trabajos/mis-trabajos')
          .then(m => m.MisTrabajos)
    },
    {
      path: 'mis-solicitudes',
      loadComponent: () =>
        import('./features/peer-to-peer/mis-solicitudes/mis-solicitudes')
          .then(m => m.MisSolicitudes)
    },
    {
      path: 'crear-solicitud',
      loadComponent: () =>
        import('./features/peer-to-peer/crear-solicitud/crear-solicitud')
          .then(m => m.CrearSolicitud)
    },
    {
      path: 'resenas-recibidas',
      loadComponent: () =>
        import('./features/peer-to-peer/resenas-recibidas/resenas-recibidas')
          .then(m => m.ResenasRecibidas)
    },
    {
      path: 'entregar/:id',
      loadComponent: () =>
        import('./features/peer-to-peer/entregar-resena/entregar-resena')
          .then(m => m.EntregarResena)
    },
{
    path: 'solicitud/:id',
    loadComponent: () =>
        import('./features/peer-to-peer/detalle-solicitud/detalle-solicitud')
          .then(m => m.DetalleSolicitud)
  }
   ]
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
