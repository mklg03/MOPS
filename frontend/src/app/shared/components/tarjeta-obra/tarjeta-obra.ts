import { Component, input, signal, effect } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Obra } from '../../../core/models/obra.model';

@Component({
    selector: 'app-tarjeta-obra',
    imports: [RouterLink],
    templateUrl: './tarjeta-obra.html',
    styleUrl: './tarjeta-obra.less'
})
export class TarjetaObra {

    obra = input.required<Obra>();

    mostrarVisibilidad = input(false);

    imagenError = signal(false);

    constructor() {

        effect(() => {

            this.obra().imagen;

            this.imagenError.set(false);

        });

    }

}