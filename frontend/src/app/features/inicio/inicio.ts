import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SesionService } from '../../core/services/sesion.service';
import { ObrasService } from '../../core/services/obras.service';

import { TarjetaObra } from '../../shared/components/tarjeta-obra/tarjeta-obra';

@Component({
    selector: 'app-inicio',
    imports: [RouterLink, TarjetaObra],
    templateUrl: './inicio.html',
    styleUrl: './inicio.less'
})
export class Inicio {

    private sesion = inject(SesionService);
    private servicioObras = inject(ObrasService);

    cargando = this.servicioObras.cargando;

    error = this.servicioObras.error;

    ngOnInit(): void {

    void this.servicioObras.cargarObras();

}

    nombre = computed(() =>
        this.sesion.usuarioActual()?.nombre.split(' ')[0]
        ?? 'Artista'
    );

    obrasRecientes = computed(() =>

        [...this.servicioObras.obtenerObrasPublicas()]
            .sort((a, b) =>

                new Date(
                    b.fechaPublicacion ?? b.fechaCreacion
                ).getTime() -

                new Date(
                    a.fechaPublicacion ?? a.fechaCreacion
                ).getTime()

            )
            .slice(0, 8)

    );

}