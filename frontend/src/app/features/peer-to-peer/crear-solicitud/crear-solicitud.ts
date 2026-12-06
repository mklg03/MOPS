import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
    Router,
    RouterLink,
    ActivatedRoute
} from '@angular/router';

import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { SesionService } from '../../../core/services/sesion.service';
import { Solicitud } from '../../../core/models/solicitud.model';
import { ObrasService } from '../../../core/services/obras.service';
import { CreditosService } from '../../../core/services/creditos.service';

@Component({
    selector: 'app-crear-solicitud',
    imports: [FormsModule, RouterLink],
    templateUrl: './crear-solicitud.html',
    styleUrl: './crear-solicitud.less'
})
export class CrearSolicitud {

    private servicio = inject(SolicitudesService);
    private sesion = inject(SesionService);
    private servicioObras = inject(ObrasService);
    private servicioCreditos = inject(CreditosService);

    private router = inject(Router);
    private ruta = inject(ActivatedRoute);

    obras = computed(() =>

        this.servicioObras.obtenerMisObras(
            this.sesion.usuarioId()
        )

    );

    aspectosDisponibles = [
        'Composición',
        'Iluminación',
        'Color',
        'Encuadre',
        'Enfoque',
        'Perspectiva',
        'Técnica',
        'Creatividad',
        'Mensaje',
        'Equilibrio visual',
        'Narrativa',
        'Impacto emocional'
    ];

    obraId = signal('');
    descripcion = signal('');
    aspectosSeleccionados = signal<string[]>([]);
    error = signal('');

    obraSeleccionada = computed(() =>

        this.obras().find(
            obra => obra.id === this.obraId()
        )

    );

    recompensa = computed(() =>
        this.aspectosSeleccionados().length
    );

    saldoDisponible = computed(() =>

        this.servicioCreditos.obtenerSaldo(
            this.sesion.usuarioId()
        )

    );

    saldoRestante = computed(() =>
        this.saldoDisponible() - this.recompensa()
    );

    saldoSuficiente = computed(() =>
        this.saldoDisponible() >= this.recompensa()
    );

    puedeCrear = computed(() =>

        this.sesion.autenticado() &&
        !!this.obraSeleccionada() &&
        this.descripcion().trim().length >= 20 &&
        this.recompensa() >= 1 &&
        this.recompensa() <= 3 &&
        this.saldoSuficiente()

    );

    constructor() {

        const obraId =
            this.ruta.snapshot.queryParamMap.get('obraId');

        if (
            obraId &&
            this.obras().some(obra => obra.id === obraId)
        ) {

            this.obraId.set(obraId);

        }

    }

    ocultarImagen(evento: Event): void {

        const imagen = evento.target as HTMLImageElement;

        imagen.style.display = 'none';

    }

    alternarAspecto(aspecto: string): void {

        this.error.set('');

        if (!this.aspectosDisponibles.includes(aspecto)) {
            return;
        }

        const seleccionados = this.aspectosSeleccionados();

        if (seleccionados.includes(aspecto)) {

            this.aspectosSeleccionados.update(actuales =>
                actuales.filter(elemento => elemento !== aspecto)
            );

        } else if (seleccionados.length < 3) {

            this.aspectosSeleccionados.update(actuales =>
                [...actuales, aspecto]
            );

        }

    }

    crear(): void {

        this.error.set('');

        const obra = this.obraSeleccionada();
        const usuario = this.sesion.usuarioActual();

        if (!this.saldoSuficiente()) {

            this.error.set(
                'No tienes suficientes créditos para crear esta solicitud.'
            );

            return;

        }

        if (!this.puedeCrear() || !obra || !usuario) {

            this.error.set(
                'Completa todos los campos requeridos.'
            );

            return;

        }

        const solicitud: Solicitud = {

            id: crypto.randomUUID(),
            obraId: obra.id,
            autorId: usuario.id,
            autorNombre: usuario.nombre,
            titulo: obra.titulo,

            descripcion: this.descripcion().trim(),

            aspectos: [...this.aspectosSeleccionados()],

            recompensa: this.recompensa(),

            estado: 'disponible'

        };

        const creada =
            this.servicio.crearSolicitud(solicitud);

        if (!creada) {

            this.error.set(
                'No se pudo crear la solicitud ni reservar los créditos.'
            );

            return;

        }

        this.router.navigate([
            '/peer-to-peer/mis-solicitudes'
        ]);

    }

}