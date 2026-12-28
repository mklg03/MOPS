import {
    Component,
    input,
    signal,
    effect,
    inject
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { Obra } from '../../../core/models/obra.model';
import { ObrasService } from '../../../core/services/obras.service';
import { SesionService } from '../../../core/services/sesion.service';

@Component({
    selector: 'app-tarjeta-obra',
    imports: [RouterLink],
    templateUrl: './tarjeta-obra.html',
    styleUrl: './tarjeta-obra.less'
})
export class TarjetaObra {

    private servicioObras = inject(ObrasService);
    private sesion = inject(SesionService);

    obra = input.required<Obra>();

    mostrarVisibilidad = input(false);

    imagenError = signal(false);
    renovandoImagen = signal(false);

    private ultimoId = '';
    private renovacionIntentada = false;
    private versionRenovacion = 0;

    constructor() {

        effect(() => {

            const obra = this.obra();

            if (obra.id !== this.ultimoId) {

                this.ultimoId = obra.id;

                this.versionRenovacion++;

                this.renovacionIntentada = false;

                this.renovandoImagen.set(false);

            }

            this.imagenError.set(false);

        });

    }

    async renovarImagen(): Promise<void> {

        if (this.renovandoImagen()) {
            return;
        }

        if (this.renovacionIntentada) {

            this.imagenError.set(true);

            return;

        }

        const id = this.obra().id;
        const imagenAnterior = this.obra().imagen;
        const usuarioId = this.sesion.usuarioId();

        const version = ++this.versionRenovacion;

        this.renovacionIntentada = true;
        this.renovandoImagen.set(true);
        this.imagenError.set(true);

        try {

            const obra =
                await this.servicioObras.cargarObra(id);

            if (
                version !== this.versionRenovacion ||
                id !== this.obra().id ||
                usuarioId !== this.sesion.usuarioId()
            ) {
                return;
            }

            if (
                obra?.imagen &&
                obra.imagen !== imagenAnterior
            ) {

                this.imagenError.set(false);

            }

        } finally {

            if (version === this.versionRenovacion) {

                this.renovandoImagen.set(false);

            }

        }

    }

}