
import {
    Component,
    inject,
    signal,
    computed,
    DestroyRef
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';

import { ObrasService } from '../../core/services/obras.service';
import { SolicitudesService } from '../../core/services/solicitudes.service';
import { SesionService } from '../../core/services/sesion.service';
import { AnalisisService } from '../../core/services/analisis.service';

import {
    ResultadoAnalisis,
    PuntoSemantico
} from '../../core/models/analisis.model';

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
    private servicioAnalisis = inject(AnalisisService);
    private destroyRef = inject(DestroyRef);

    private peticionAnalisis?: Subscription;

    obraId = signal('');
    aspectoSeleccionado = signal('');

    niveles = [1, 2, 3, 4, 5];

    nivelesPuntuacion = [
        1, 1.5, 2, 2.5, 3,
        3.5, 4, 4.5, 5
    ];

    imagenError = signal(false);

    constructor() {

        this.destroyRef.onDestroy(() => {
            this.peticionAnalisis?.unsubscribe();
        });

    }

    ngOnInit(): void {

    void this.servicioObras.cargarObras();

    void this.servicioSolicitudes.cargarSolicitudes();

}

    /* ==========================================
       SELECCIÓN Y DATOS DE LA OBRA
    ========================================== */

  obras = computed(() =>
    this.servicioObras
        .obtenerMisObras(this.sesion.usuarioId())
        .filter(obra =>
            this.obtenerResenasConfirmadas(obra.id).length > 0
        )
);

obraSeleccionada = computed(() =>
    this.obras().find(
        obra => obra.id === this.obraId()
    ) ?? null
);

resenas = computed(() => {
    const obra = this.obraSeleccionada();

    return obra
        ? this.obtenerResenasConfirmadas(obra.id)
        : [];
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

    /* ==========================================
       ESTADÍSTICAS CUANTITATIVAS
    ========================================== */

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

                return {
                    aspecto,
                    cantidad,
                    promedio: suma / cantidad,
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

    /* ==========================================
       DISTRIBUCIÓN DE PUNTUACIONES
    ========================================== */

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

    /* ==========================================
       GRÁFICO RADIAL
    ========================================== */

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

    private obtenerResenasConfirmadas(obraId: string) {

    const usuarioId = this.sesion.usuarioId();

    return this.servicioSolicitudes
        .obtenerResenasPorObra(obraId)
        .filter(resena => {

            const solicitud = this.servicioSolicitudes
                .obtenerPorId(resena.solicitudId);

            return solicitud?.estado === 'completada' &&
                solicitud.autorId === usuarioId &&
                solicitud.obraId === obraId &&
                resena.autorId === usuarioId &&
                resena.obraId === obraId &&
                resena.evaluadorId === solicitud.evaluadorId;

        });

}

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

    /* ==========================================
       ESTADO DEL ANÁLISIS SEMÁNTICO
    ========================================== */

    resultadoAnalisis = signal<ResultadoAnalisis | null>(null);

    analizando = signal(false);
    errorAnalisis = signal('');

    resenaSeleccionadaId = signal('');

    aspectoSemantico = signal('');

    grupoSeleccionadoId = signal<number | null>(null);

    cantidadCorrespondencias = signal(3);

    soloAspectoCompartido = signal(false);

    mostrarAgrupaciones = signal(true);

    /* Dimensiones del espacio gráfico */

    anchoMapa = 800;
    altoMapa = 500;
    margenMapa = 65;

    coloresGrupos = [
        '#BC5148',
        '#537EAA',
        '#D5AC49',
        '#668C62',
        '#D88B50',
        '#9478A5',
        '#579C9C',
        '#B77D96',
        '#8B7964',
        '#798AAB'
    ];

    /* ==========================================
       COMUNICACIÓN CON BACKEND
    ========================================== */

   ejecutarAnalisis(): void {

    const obra = this.obraSeleccionada();
    const usuarioId = this.sesion.usuarioId();

    if (
        !obra ||
        !usuarioId ||
        obra.autorId !== usuarioId ||
        this.analizando()
    ) {
        return;
    }

    if (!this.resenas().length) {
        return;
    }

    this.limpiarAnalisis();

    this.analizando.set(true);

    this.peticionAnalisis = this.servicioAnalisis
        .analizarObra(obra.id)
        .subscribe({

            next: resultado => {

                if (
                    this.obraId() !== obra.id ||
                    this.sesion.usuarioId() !== usuarioId
                ) {

                    this.analizando.set(false);

                    return;

                }

                this.resultadoAnalisis.set(resultado);

                if (resultado.puntos.length === 1) {

                    this.seleccionarResena(
                        resultado.puntos[0].resenaId
                    );

                }

                this.analizando.set(false);

            },

            error: error => {

                if (
                    this.obraId() !== obra.id ||
                    this.sesion.usuarioId() !== usuarioId
                ) {

                    this.analizando.set(false);

                    return;

                }

                console.error(
                    'Error de análisis semántico:',
                    error
                );

                const mensaje = error.error?.error;

                this.errorAnalisis.set(

                    typeof mensaje === 'string'
                        ? mensaje
                        : error.status === 0
                            ? 'No se pudo conectar con el backend.'
                            : 'No fue posible procesar las reseñas.'

                );

                this.analizando.set(false);

            }

        });

}

    private limpiarAnalisis(): void {

        this.peticionAnalisis?.unsubscribe();
        this.peticionAnalisis = undefined;

        this.resultadoAnalisis.set(null);
        this.analizando.set(false);
        this.errorAnalisis.set('');

        this.resenaSeleccionadaId.set('');
        this.aspectoSemantico.set('');
        this.grupoSeleccionadoId.set(null);

        this.cantidadCorrespondencias.set(3);
        this.soloAspectoCompartido.set(false);
        this.mostrarAgrupaciones.set(true);

    }

    /* ==========================================
       INFORMACIÓN SEMÁNTICA
    ========================================== */

    gruposSemanticos = computed(() =>
        this.resultadoAnalisis()?.grupos ?? []
    );

    dimensionesPercepcion = computed(() =>

        this.gruposSemanticos().filter(
            grupo => !grupo.grupoUnitario
        )

    );

    aspectosSemanticos = computed(() =>

        (this.resultadoAnalisis()?.estadisticasPorAspecto ?? [])
            .map(aspecto => aspecto.aspecto)

    );

    resenaSeleccionada = computed(() =>

        this.resultadoAnalisis()?.puntos.find(
            punto =>
                punto.resenaId === this.resenaSeleccionadaId()
        ) ?? null

    );

    grupoSeleccionado = computed(() =>

        this.gruposSemanticos().find(
            grupo => grupo.id === this.grupoSeleccionadoId()
        ) ?? null

    );

    /* ==========================================
       NORMALIZACIÓN DE COORDENADAS T-SNE
    ========================================== */

    nodosMapa = computed(() => {

        const puntos = this.resultadoAnalisis()?.puntos ?? [];

        if (!puntos.length) {
            return [];
        }

        const centroX = this.anchoMapa / 2;
        const centroY = this.altoMapa / 2;

        const anchoUtil =
            this.anchoMapa - this.margenMapa * 2;

        const altoUtil =
            this.altoMapa - this.margenMapa * 2;

        const validos = puntos.filter(punto =>

            punto.x !== null &&
            punto.y !== null &&
            Number.isFinite(punto.x) &&
            Number.isFinite(punto.y)

        );

        /*
         * Distribución auxiliar cuando no existe
         * una proyección semántica válida.
         */

        if (validos.length !== puntos.length) {

            const radio =
                Math.min(anchoUtil, altoUtil) * 0.35;

            return puntos.map((punto, indice) => {

                const angulo =
                    2 * Math.PI * indice / puntos.length -
                    Math.PI / 2;

                return {
                    ...punto,
                    etiqueta: `R${indice + 1}`,
                    mapaX: centroX + radio * Math.cos(angulo),
                    mapaY: centroY + radio * Math.sin(angulo)
                };

            });

        }

        const valoresX = validos.map(punto => punto.x!);
        const valoresY = validos.map(punto => punto.y!);

        const minimoX = Math.min(...valoresX);
        const maximoX = Math.max(...valoresX);

        const minimoY = Math.min(...valoresY);
        const maximoY = Math.max(...valoresY);

        const rangoX = maximoX - minimoX;
        const rangoY = maximoY - minimoY;

        const escala = Math.min(

            rangoX > 0
                ? anchoUtil / rangoX
                : Infinity,

            rangoY > 0
                ? altoUtil / rangoY
                : Infinity

        );

        const escalaFinal =
            Number.isFinite(escala) ? escala : 1;

        const medioX = (minimoX + maximoX) / 2;
        const medioY = (minimoY + maximoY) / 2;

        return puntos.map((punto, indice) => ({

            ...punto,

            etiqueta: `R${indice + 1}`,

            mapaX: centroX +
                (punto.x! - medioX) * escalaFinal,

            mapaY: centroY -
                (punto.y! - medioY) * escalaFinal

        }));

    });

    tieneProyeccionSemantica = computed(() =>

        this.resultadoAnalisis()?.perplejidad != null

    );

    /* ==========================================
       REPRESENTACIÓN DE AGRUPACIONES
    ========================================== */

   regionesMapa = computed(() =>

    this.dimensionesPercepcion().flatMap(grupo => {

        const nodos = this.nodosMapa().filter(
            nodo => nodo.grupo === grupo.id
        );

        if (nodos.length < 2) {
            return [];
        }

        const xs = nodos.map(nodo => nodo.mapaX);
        const ys = nodos.map(nodo => nodo.mapaY);

        const minimoX = Math.min(...xs);
        const maximoX = Math.max(...xs);

        const minimoY = Math.min(...ys);
        const maximoY = Math.max(...ys);

        const centroX = (minimoX + maximoX) / 2;
        const centroY = (minimoY + maximoY) / 2;

        const radioX = (maximoX - minimoX) / 2 + 30;
        const radioY = (maximoY - minimoY) / 2 + 30;

        return [{
            id: grupo.id,
            nombre: grupo.nombre,
            cantidad: grupo.cantidad,

            centroX,
            centroY,
            radioX,
            radioY,

            etiquetaX: centroX,
            etiquetaY: Math.max(
                18,
                centroY - radioY - 12
            ),

            color: this.obtenerColorGrupo(grupo.id)
        }];

    })

);
    obtenerColorGrupo(id: number | null): string {

        if (id === null) {
            return '#A39C91';
        }

        return this.coloresGrupos[
            id % this.coloresGrupos.length
        ];

    }

    obtenerNombreGrupo(id: number | null): string {

        if (id === null) {
            return 'Sin agrupación';
        }

        return this.gruposSemanticos().find(
            grupo => grupo.id === id
        )?.nombre ?? 'Sin identificar';

    }

    /* ==========================================
       VALORACIONES EN LA RED
    ========================================== */

    obtenerPuntuacionNodo(
        nodo: PuntoSemantico,
        aspecto: string
    ): number | null {

        if (!aspecto) {
            return null;
        }

        return nodo.valoraciones.find(

            valoracion =>
                valoracion.aspecto.toLowerCase() ===
                aspecto.toLowerCase()

        )?.puntuacion ?? null;

    }

    obtenerColorPuntuacion(
        puntuacion: number | null
    ): string {

        if (puntuacion === null) {
            return '#A39C91';
        }

        if (puntuacion < 3) {
            return '#BC5148';
        }

        if (puntuacion < 4) {
            return '#D5AC49';
        }

        return '#668C62';

    }

    obtenerColorNodo(nodo: PuntoSemantico): string {

        const aspecto = this.aspectoSemantico();

        if (!aspecto) {
            return this.obtenerColorGrupo(nodo.grupo);
        }

        return this.obtenerColorPuntuacion(
            this.obtenerPuntuacionNodo(nodo, aspecto)
        );

    }

    obtenerEtiquetaNodo(
        nodo: PuntoSemantico & { etiqueta: string }
    ): string {

        const aspecto = this.aspectoSemantico();

        if (!aspecto) {
            return nodo.etiqueta;
        }

        const puntuacion =
            this.obtenerPuntuacionNodo(nodo, aspecto);

        return puntuacion === null
            ? '–'
            : String(puntuacion);

    }

    obtenerNombreNodo(nodo: PuntoSemantico): string {

    return nodo.nombre?.trim() ||
        'Temática sin identificar';

}

obtenerDescriptoresNodo(nodo: PuntoSemantico) {

    return nodo.descriptores ?? [];

}

obtenerEtiquetaTematicaNodo(
    nodo: PuntoSemantico
): string {

    const nombre = this.obtenerNombreNodo(nodo);

    const longitudMaxima = 32;

    return nombre.length > longitudMaxima
        ? nombre.slice(0, longitudMaxima - 1) + '…'
        : nombre;

}

esGrupoUnitario(id: number | null): boolean {

    if (id === null) {
        return false;
    }

    return this.gruposSemanticos().some(
        grupo =>
            grupo.id === id &&
            grupo.grupoUnitario
    );

}

    /* ==========================================
       CORRESPONDENCIAS SEMÁNTICAS
    ========================================== */

    correspondenciasSeleccionadas = computed(() => {

        const resultado = this.resultadoAnalisis();
        const id = this.resenaSeleccionadaId();
        const aspecto = this.aspectoSemantico();

        if (!resultado || !id) {
            return [];
        }

        return resultado.relaciones

            .filter(relacion =>

                relacion.resenaA === id ||
                relacion.resenaB === id

            )

            .filter(relacion => {

                if (!this.soloAspectoCompartido() || !aspecto) {
                    return true;
                }

                return relacion.aspectosCompartidos.some(
                    compartido =>
                        compartido.toLowerCase() ===
                        aspecto.toLowerCase()
                );

            })

            .sort((a, b) =>
                b.similitudCoseno - a.similitudCoseno
            )

            .slice(0, this.cantidadCorrespondencias())

            .flatMap(relacion => {

                const seleccionadaEsA =
                    relacion.resenaA === id;

                const otroId = seleccionadaEsA
                    ? relacion.resenaB
                    : relacion.resenaA;

                const resena = resultado.puntos.find(
                    punto => punto.resenaId === otroId
                );

                if (!resena) {
                    return [];
                }

                const nodo = this.nodosMapa().find(
                    elemento => elemento.resenaId === otroId
                );

                return [{

                    ...relacion,

                    resena,

                    etiqueta: nodo?.etiqueta ?? otroId,

                    nombreGrupo:
                        this.obtenerNombreGrupo(resena.grupo),

                    comparaciones: relacion.comparaciones.map(
                        comparacion => ({

                            aspecto: comparacion.aspecto,

                            puntuacionSeleccionada:
                                seleccionadaEsA
                                    ? comparacion.puntuacionA
                                    : comparacion.puntuacionB,

                            puntuacionRelacionada:
                                seleccionadaEsA
                                    ? comparacion.puntuacionB
                                    : comparacion.puntuacionA,

                            diferencia: comparacion.diferencia

                        })
                    )

                }];

            });

    });

   conexionesMapa = computed(() => {

    const origen = this.nodosMapa().find(
        nodo =>
            nodo.resenaId === this.resenaSeleccionadaId()
    );

    if (!origen) {
        return [];
    }

    return this.correspondenciasSeleccionadas()
        .flatMap(correspondencia => {

            const destino = this.nodosMapa().find(
                nodo =>
                    nodo.resenaId ===
                    correspondencia.resena.resenaId
            );

            if (!destino) {
                return [];
            }

            const comparaciones =
                correspondencia.comparaciones;

            const cantidadAspectos =
                comparaciones.length;

            const anchoEtiqueta = 230;

            const altoEtiqueta =
                66 + Math.max(1, cantidadAspectos) * 22;

            const centroX =
                (origen.mapaX + destino.mapaX) / 2;

            const centroY =
                (origen.mapaY + destino.mapaY) / 2;

            const etiquetaX = Math.max(
                10,
                Math.min(
                    centroX - anchoEtiqueta / 2,
                    this.anchoMapa - anchoEtiqueta - 10
                )
            );

            const etiquetaY = Math.max(
                10,
                Math.min(
                    centroY - altoEtiqueta / 2,
                    this.altoMapa - altoEtiqueta - 10
                )
            );

            return [{

                id: destino.resenaId,

                x1: origen.mapaX,
                y1: origen.mapaY,

                x2: destino.mapaX,
                y2: destino.mapaY,

                similitud:
                    correspondencia.similitudCoseno,

                porcentajeEnfoque: Math.round(
                    correspondencia.similitudCoseno * 100
                ),

                grosor: 1 + Math.max(
                    0,
                    correspondencia.similitudCoseno
                ) * 3,

                cantidadAspectos,

                comparaciones,

                etiquetaX,
                etiquetaY,

                anchoEtiqueta,
                altoEtiqueta,

                etiquetaOrigen: origen.etiqueta,
                etiquetaDestino: destino.etiqueta

            }];

        });

});

    /* ==========================================
       INTERACCIÓN CON EL GRAFO
    ========================================== */

    seleccionarResena(id: string): void {

        if (!this.nodosMapa().some(
            nodo => nodo.resenaId === id
        )) {
            return;
        }

        this.resenaSeleccionadaId.set(id);
        this.grupoSeleccionadoId.set(null);

    }

    seleccionarGrupo(id: number): void {

        if (!this.gruposSemanticos().some(
            grupo => grupo.id === id
        )) {
            return;
        }

        this.grupoSeleccionadoId.set(id);
        this.resenaSeleccionadaId.set('');

    }

    seleccionarAspectoSemantico(aspecto: string): void {

        if (
            aspecto &&
            !this.aspectosSemanticos().includes(aspecto)
        ) {
            return;
        }

        this.aspectoSemantico.set(aspecto);

        if (!aspecto) {
            this.soloAspectoCompartido.set(false);
        }

    }

    cambiarCantidadCorrespondencias(cantidad: number): void {

        if (
            !Number.isInteger(cantidad) ||
            cantidad < 1 ||
            cantidad > 200
        ) {
            return;
        }

        this.cantidadCorrespondencias.set(cantidad);

    }

    alternarAspectoCompartido(): void {

        if (!this.aspectoSemantico()) {
            return;
        }

        this.soloAspectoCompartido.update(
            valor => !valor
        );

    }

    alternarAgrupaciones(): void {

        this.mostrarAgrupaciones.update(
            valor => !valor
        );

    }

    esNodoRelacionado(id: string): boolean {

        return this.correspondenciasSeleccionadas().some(

            correspondencia =>
                correspondencia.resena.resenaId === id

        );

    }

    obtenerOpacidadNodo(nodo: PuntoSemantico): number {

        const grupo = this.grupoSeleccionadoId();

        if (grupo !== null) {
            return nodo.grupo === grupo ? 1 : 0.25;
        }

        const seleccionada = this.resenaSeleccionadaId();

        if (!seleccionada) {
            return 1;
        }

        return (
            nodo.resenaId === seleccionada ||
            this.esNodoRelacionado(nodo.resenaId)
        ) ? 1 : 0.3;

    }

    limpiarSeleccionSemantica(): void {

        this.resenaSeleccionadaId.set('');
        this.grupoSeleccionadoId.set(null);

    }

    /* ==========================================
       SELECCIÓN DE OBRAS
    ========================================== */

    seleccionarObra(id: string): void {

        if (!this.obras().some(obra => obra.id === id)) {
            return;
        }

        this.limpiarAnalisis();

        this.imagenError.set(false);
        this.aspectoSeleccionado.set('');
        this.obraId.set(id);

    }

    cambiarObra(): void {

        this.limpiarAnalisis();

        this.obraId.set('');
        this.aspectoSeleccionado.set('');
        this.imagenError.set(false);

    }

}
