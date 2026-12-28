import { Component, inject, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SesionService } from '../../core/services/sesion.service';

@Component({
    selector: 'app-perfil',
    imports: [RouterLink],
    templateUrl: './perfil.html',
    styleUrl: './perfil.less'
})
export class Perfil {

    private sesion = inject(SesionService);
    private router = inject(Router);

    usuario = this.sesion.usuarioActual;

    saldo = this.sesion.saldo;

    inicial = computed(
        () => this.usuario()?.nombre.charAt(0).toUpperCase() ?? ''
    );

async cerrarSesion(): Promise<void> {

    try {

        await this.sesion.cerrarSesion();

        await this.router.navigate(['/sesion']);

    } catch (error) {

        console.error('No se pudo cerrar la sesión:', error);

    }

}

}