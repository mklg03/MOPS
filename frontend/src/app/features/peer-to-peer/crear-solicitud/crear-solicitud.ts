import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SolicitudesService } from '../../../core/services/solicitudes.service';
import { Solicitud } from '../../../core/models/solicitud.model';

@Component({
    selector: 'app-crear-solicitud',
    imports: [FormsModule, RouterLink],
    templateUrl: './crear-solicitud.html',
    styleUrl: './crear-solicitud.less'
})
export class CrearSolicitud {

    private servicio = inject(SolicitudesService);
    private router = inject(Router);

    private usuarioId = 'user001';
    private usuarioNombre = 'Carlos Martínez';

    obras = [
        {
            id: 'obra001',
            titulo: 'Entre montañas',
            imagen: '/obras/montanas.jpg'
        },
        {
            id: 'obra004',
            titulo: 'Atardecer urbano',
            imagen: '/obras/atardecer.jpg'
        },
        {
            id: 'obra005',
            titulo: 'Contrastes',
            imagen: '/obras/contrastes.jpg'
        }
    ];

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
        this.obras.find(
            obra => obra.id === this.obraId()
        )
    );

    recompensa = computed(
        () => this.aspectosSeleccionados().length
    );

    puedeCrear = computed(() =>
        !!this.obraSeleccionada() &&
        this.descripcion().trim().length >= 20 &&
        this.recompensa() >= 1 &&
        this.recompensa() <= 3
    );

    alternarAspecto(aspecto: string): void {

        const seleccionados = this.aspectosSeleccionados();

        if (seleccionados.includes(aspecto)) {

            this.aspectosSeleccionados.update(
                actuales => actuales.filter(
                    elemento => elemento !== aspecto
                )
            );

        } else if (seleccionados.length < 3) {

            this.aspectosSeleccionados.update(
                actuales => [...actuales, aspecto]
            );

        }

    }

    crear(): void {

        const obra = this.obraSeleccionada();

        if (!this.puedeCrear() || !obra) {
            this.error.set(
                'Completa todos los campos requeridos.'
            );
            return;
        }

        const solicitud: Solicitud = {
            id: crypto.randomUUID(),
            obraId: obra.id,
            autorId: this.usuarioId,
            autorNombre: this.usuarioNombre,
            titulo: obra.titulo,
            imagen: obra.imagen,
            descripcion: this.descripcion().trim(),
            aspectos: [...this.aspectosSeleccionados()],
            recompensa: this.recompensa(),
            estado: 'disponible'
        };

        this.servicio.crearSolicitud(solicitud);

        this.router.navigate([
            '/peer-to-peer/mis-solicitudes'
        ]);

    }

}