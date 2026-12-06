import { Component, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

import { ObrasService } from '../../core/services/obras.service';
import { SolicitudesService } from '../../core/services/solicitudes.service';
import { SesionService } from '../../core/services/sesion.service';

@Component({
    selector: 'app-analitica',
    imports: [RouterLink, DecimalPipe],
    templateUrl: './analitica.html',
    styleUrl: './analitica.less'
})
export class Analitica {

    private servicioObras = inject(ObrasService);
    private servicioSolicitudes = inject(SolicitudesService);
    private sesion = inject(SesionService);

    obraId = signal('');
    aspectoSeleccionado = signal('');

   niveles = [1, 2, 3, 4, 5];

nivelesPuntuacion = [
    1,
    1.5,
    2,
    2.5,
    3,
    3.5,
    4,
    4.5,
    5
];;

    imagenError = signal(false);

    obras = computed(() =>

        this.servicioObras
            .obtenerMisObras(this.sesion.usuarioId())
            .filter(obra =>

                this.servicioSolicitudes
                    .obtenerResenasPorObra(obra.id)
                    .length > 0

            )

    );

    obraSeleccionada = computed(() =>

        this.obras().find(
            obra => obra.id === this.obraId()
        )

    );

    resenas = computed(() => {

        const obra = this.obraSeleccionada();

        if (!obra) {
            return [];
        }

        return this.servicioSolicitudes.obtenerResenasPorObra(
            obra.id
        );

    });

    solicitudes = computed(() =>

        this.servicioSolicitudes
            .obtenerMisSolicitudes(this.sesion.usuarioId())
            .filter(solicitud =>
                solicitud.obraId === this.obraSeleccionada()?.id
            )

    );

    visualizaciones = computed(() =>
        this.obraSeleccionada()?.visualizaciones ?? 0
    );

    descargas = computed(() =>
        this.obraSeleccionada()?.descargas ?? 0
    );

    totalResenas = computed(() =>
        this.resenas().length
    );

    totalSolicitudes = computed(() =>
        this.solicitudes().length
    );

    solicitudesCompletadas = computed(() =>

        this.solicitudes().filter(
            solicitud => solicitud.estado === 'completada'
        ).length

    );

    /* Estadísticas cuantitativas */

    aspectosEvaluados = computed(() => {

        const agrupaciones = new Map<string, number[]>();

        for (const resena of this.resenas()) {

            for (const valoracion of resena.valoraciones ?? []) {

              if (
    !Number.isInteger(valoracion.puntuacion * 2) ||
    valoracion.puntuacion < 1 ||
    valoracion.puntuacion > 5
) {
    continue;
}

                const puntuaciones =
                    agrupaciones.get(valoracion.aspecto) ?? [];

                puntuaciones.push(valoracion.puntuacion);

                agrupaciones.set(
                    valoracion.aspecto,
                    puntuaciones
                );

            }

        }

        return Array.from(agrupaciones.entries())

            .map(([aspecto, puntuaciones]) => {

                const cantidad = puntuaciones.length;

                const suma = puntuaciones.reduce(
                    (total, puntuacion) => total + puntuacion,
                    0
                );

                const promedio = suma / cantidad;

                return {

                    aspecto,

                    cantidad,

                    promedio,

                    minimo: Math.min(...puntuaciones),

                    maximo: Math.max(...puntuaciones),

                    puntuaciones

                };

            })

            .sort((a, b) =>
                b.promedio - a.promedio ||
                a.aspecto.localeCompare(b.aspecto)
            );

    });

    totalAspectos = computed(() =>
        this.aspectosEvaluados().length
    );

    totalValoraciones = computed(() =>

        this.aspectosEvaluados().reduce(
            (total, aspecto) => total + aspecto.cantidad,
            0
        )

    );

    /* Distribución de puntuaciones */

    estadisticaSeleccionada = computed(() =>

        this.aspectosEvaluados().find(
            aspecto =>
                aspecto.aspecto === this.aspectoSeleccionado()
        )

    );

    distribucionPuntuaciones = computed(() => {

    const aspecto = this.estadisticaSeleccionada();

    if (!aspecto) {
        return [];
    }

    return this.nivelesPuntuacion.map(nivel => {

        const cantidad = aspecto.puntuaciones.filter(
            puntuacion => puntuacion === nivel
        ).length;

        return {

            nivel,

            cantidad,

            porcentaje:
                (cantidad / aspecto.cantidad) * 100

        };

    });

});

    seleccionarAspecto(aspecto: string): void {

        if (
            !this.aspectosEvaluados().some(
                elemento => elemento.aspecto === aspecto
            )
        ) {
            return;
        }

        this.aspectoSeleccionado.set(aspecto);

    }

    /* Gráfico radial */

    centroRadar = 220;
    radioRadar = 130;

    ejesRadar = computed(() => {

        const aspectos = [...this.aspectosEvaluados()]
            .sort((a, b) =>
                a.aspecto.localeCompare(b.aspecto)
            );

        const cantidad = aspectos.length;

        if (cantidad < 3) {
            return [];
        }

        return aspectos.map((aspecto, indice) => {

            const angulo =
                (2 * Math.PI * indice / cantidad) -
                Math.PI / 2;

            return {

                aspecto: aspecto.aspecto,

                promedio: aspecto.promedio,

                cantidad: aspecto.cantidad,

                angulo,

                x: this.centroRadar +
                    this.radioRadar * Math.cos(angulo),

                y: this.centroRadar +
                    this.radioRadar * Math.sin(angulo),

                etiquetaX: this.centroRadar +
                    (this.radioRadar + 25) * Math.cos(angulo),

                etiquetaY: this.centroRadar +
                    (this.radioRadar + 25) * Math.sin(angulo)

            };

        });

    });

    obtenerPoligonoRadar(nivel: number): string {

        const radio = this.radioRadar * nivel / 5;

        return this.ejesRadar().map(eje => {

            const x = this.centroRadar +
                radio * Math.cos(eje.angulo);

            const y = this.centroRadar +
                radio * Math.sin(eje.angulo);

            return `${x},${y}`;

        }).join(' ');

    }

    puntosRadar = computed(() =>

        this.ejesRadar().map(eje => {

            const radio =
                this.radioRadar * eje.promedio / 5;

            return {

                ...eje,

                puntoX: this.centroRadar +
                    radio * Math.cos(eje.angulo),

                puntoY: this.centroRadar +
                    radio * Math.sin(eje.angulo)

            };

        })

    );

    poligonoValoraciones = computed(() =>

        this.puntosRadar().map(punto =>
            `${punto.puntoX},${punto.puntoY}`
        ).join(' ')

    );

    /* Selección de obras */

    seleccionarObra(id: string): void {

        if (!this.obras().some(obra => obra.id === id)) {
            return;
        }

        this.imagenError.set(false);
        this.aspectoSeleccionado.set('');
        this.obraId.set(id);

    }

    cambiarObra(): void {

        this.obraId.set('');
        this.aspectoSeleccionado.set('');
        this.imagenError.set(false);

    }

}