import {Component, signal} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';


@Component({
  selector: 'app-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './layout.html',
  styleUrl: './layout.less',
})

export class Layout {
  menuAbierto = signal(false);

  navegacion = [

    {
      titulo: 'Descubrir',
      opciones: [
        {nombre: 'Inicio', ruta: '/inicio', icono: 'pi-home', color: 'amarillo'},
        {nombre: 'Explorar', ruta: '/explorar', icono: 'pi-search', color: 'azul'},
        {nombre: 'Colecciones', ruta: '/colecciones', icono: 'pi-heart', color: 'rojo'},
        {nombre: 'Descargas', ruta: '/descargas', icono: 'pi-user', color: 'verde'}
     ]
    },

     {
      titulo: 'Mi espacio',
      opciones: [
        {nombre: 'Mis obras', ruta: '/mis-obras', icono: 'pi-home', color: 'amarillo'},
        {nombre: 'Analítica', ruta: '/analitica', icono: 'pi-search', color: 'azul'},
        {nombre: 'Mis tokens', ruta: '/tokens', icono: 'pi-heart', color: 'rojo'},
        {nombre: 'Mi perfil', ruta: '/perfil', icono: 'pi-user', color: 'verde'}
     ]
    },
  ];

alternarMenu(): void {
  this.menuAbierto.update((valor) => !valor);
}

}
