import { Component, inject, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ObrasService } from '../../core/services/obras.service';
import { SesionService } from '../../core/services/sesion.service';
import { VisibilidadObra } from '../../core/models/obra.model';

import { TarjetaObra } from '../../shared/components/tarjeta-obra/tarjeta-obra';

@Component({
    selector: 'app-mis-obras',
    imports: [RouterLink, TarjetaObra],
    templateUrl: './mis-obras.html',
    styleUrl: './mis-obras.less'
})
export class MisObras {

    private servicioObras = inject(ObrasService);
    private sesion = inject(SesionService);

    filtro = signal<'todas' | VisibilidadObra>('todas');

    error = signal('');

    cargando = this.servicioObras.cargando;

    actualizandoId = signal<string | null>(null);

    obras = computed(() =>
        this.servicioObras.obtenerMisObras(
            this.sesion.usuarioId()
        )
    );

    totalObras = computed(() =>
        this.obras().length
    );

    totalPublicas = computed(() =>
        this.obras().filter(
            obra => obra.visibilidad === 'publica'
        ).length
    );

    totalPrivadas = computed(() =>
        this.obras().filter(
            obra => obra.visibilidad === 'privada'
        ).length
    );

    obrasFiltradas = computed(() => {

        const filtro = this.filtro();

        if (filtro === 'todas') {
            return this.obras();
        }

        return this.obras().filter(
            obra => obra.visibilidad === filtro
        );

    });

    async cambiarVisibilidad(
        obraId: string,
        visibilidad: VisibilidadObra
    ): Promise<void> {

        if (this.actualizandoId() !== null) {
            return;
        }

        this.error.set('');
        this.actualizandoId.set(obraId);

        try {

            const actualizada =
                await this.servicioObras.cambiarVisibilidad(
                    obraId,
                    this.sesion.usuarioId(),
                    visibilidad
                );

            if (!actualizada) {

                this.error.set(
                    this.servicioObras.error() ||
                    'No se pudo cambiar la visibilidad de la obra.'
                );

            }

        } catch (error) {

            console.error(
                'Error al cambiar visibilidad:',
                error
            );

            this.error.set(
                'No se pudo completar la operación.'
            );

        } finally {

            this.actualizandoId.set(null);

        }

    }
    ngOnInit(): void {

    void this.servicioObras.cargarObras();

}

}