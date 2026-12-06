import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { SesionService } from '../../core/services/sesion.service';
import { CreditosService } from '../../core/services/creditos.service';

@Component({
    selector: 'app-sesion',
    imports: [FormsModule],
    templateUrl: './sesion.html',
    styleUrl: './sesion.less'
})
export class Sesion {

    private servicio = inject(SesionService);
    private servicioCreditos = inject(CreditosService);
    private router = inject(Router);

    modo = signal<'acceso' | 'registro'>('acceso');

    nombre = signal('');
    correo = signal('');
    error = signal('');

    esRegistro = computed(
        () => this.modo() === 'registro'
    );

    puedeContinuar = computed(() =>
        this.correo().trim().length > 0 &&
        (!this.esRegistro() || this.nombre().trim().length > 0)
    );

    cambiarModo(): void {

        this.modo.update(actual =>
            actual === 'acceso'
                ? 'registro'
                : 'acceso'
        );

        this.error.set('');

    }

    continuar(): void {

        this.error.set('');

        if (!this.puedeContinuar()) {
            return;
        }

        const registro = this.esRegistro();

        const resultado = registro
            ? this.servicio.registrar(
                this.nombre(),
                this.correo()
            )
            : this.servicio.acceder(
                this.correo()
            );

        if (resultado) {

            if (registro) {

                const registrado =
                    this.servicioCreditos.registrarBienvenida(
                        this.servicio.usuarioId()
                    );

                if (!registrado) {

                    console.error(
                        'No se pudo registrar el movimiento de bienvenida.'
                    );

                }

            }

            this.router.navigate(['/inicio']);

        } else {

            this.error.set(
                registro
                    ? 'No se pudo registrar el usuario.'
                    : 'No se encontró el usuario.'
            );

        }

    }

}