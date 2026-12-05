import { Component, signal, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionService } from '../core/services/sesion.service';


@Component({
  selector: 'app-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './layout.html',
  styleUrl: './layout.less',
})

export class Layout {

  sesion = inject(SesionService);
  menuAbierto = signal(false);

  navegacion = [

    {
      titulo: 'Descubrir',
      opciones: [
 
        {nombre: 'Inicio', ruta: '/inicio', icono: 'pi-home', color: 'amarillo'},
        {nombre: 'Explorar', ruta: '/explorar', icono: 'pi-search', color: 'azul'},
        {nombre: 'Colecciones', ruta: '/colecciones', icono: 'pi-heart', color: 'rojo'},
        {nombre: 'Descargas', ruta: '/descargas', icono: 'pi-download', color: 'verde'}
     ]
    },

   


     {
      titulo: 'Mi espacio',
      opciones: [
        {nombre: 'Mis obras', ruta: '/mis-obras', icono: 'pi-images', color: 'amarillo'},
        {nombre: 'Analítica', ruta: '/analitica', icono: 'pi-chart-bar', color: 'azul'},
     ]
    },
  ];

alternarMenu(): void {
  this.menuAbierto.update((valor) => !valor);
}

}
