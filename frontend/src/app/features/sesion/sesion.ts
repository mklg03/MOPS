import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { SesionService } from '../../core/services/sesion.service';

@Component({
    selector: 'app-sesion',
    imports: [FormsModule],
    templateUrl: './sesion.html',
    styleUrl: './sesion.less'
})
export class Sesion {

    private servicio = inject(SesionService);
    private router = inject(Router);

    modo = signal<'acceso' | 'registro'>('acceso');

    nombre = signal('');
    correo = signal('');
    contrasena = signal('');
    mostrarContrasena = signal(false);

    error = signal('');

    procesando = this.servicio.procesando;
    inicializando = this.servicio.inicializando;

    esRegistro = computed(
        () => this.modo() === 'registro'
    );

    puedeContinuar = computed(() =>

        !this.procesando() &&
        !this.inicializando() &&
        this.correo().trim().length > 0 &&
        this.contrasena().length >= 6 &&
        (
            !this.esRegistro() ||
            (
                this.nombre().trim().length >= 3 &&
                this.nombre().trim().length <= 100
            )
        )

    );

    cambiarModo(): void {

        if (this.procesando()) {
            return;
        }

        this.modo.update(actual =>
            actual === 'acceso'
                ? 'registro'
                : 'acceso'
        );

        this.error.set('');
        this.contrasena.set('');
        this.mostrarContrasena.set(false);

    }

    alternarContrasena(): void {

        this.mostrarContrasena.update(actual => !actual);

    }

    async continuar(): Promise<void> {

        this.error.set('');

        if (!this.puedeContinuar()) {
            return;
        }

        const resultado = this.esRegistro()

            ? await this.servicio.registrar(
                this.nombre(),
                this.correo(),
                this.contrasena()
            )

            : await this.servicio.acceder(
                this.correo(),
                this.contrasena()
            );

        if (resultado) {

            this.contrasena.set('');

            await this.router.navigate(['/inicio']);

        } else {

            this.error.set(
                this.servicio.errorSesion() ||
                'No se pudo completar la operación.'
            );

        }

    }

}