import { Component, inject, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SolicitudesService } from '../../../core/services/solicitudes.service';

@Component({
    selector: 'app-entregar-resena',
    imports: [RouterLink, FormsModule],
    templateUrl: './entregar-resena.html',
    styleUrl: './entregar-resena.less'
})
export class EntregarResena {

    private servicio = inject(SolicitudesService);
    private ruta = inject(ActivatedRoute);
    private router = inject(Router);

    private usuarioId = 'user004';

    id = this.ruta.snapshot.paramMap.get('id') ?? '';

    solicitud = computed(
        () => this.servicio.obtenerPorId(this.id)
    );

    contenido = signal('');
    error = signal('');

    caracteres = computed(
        () => this.contenido().trim().length
    );

    puedeEntregar = computed(() => {
        const solicitud = this.solicitud();

        return (
            solicitud?.estado === 'aceptada' &&
            solicitud.evaluadorId === this.usuarioId &&
            this.caracteres() >= 50
        );
    });

    entregar(): void {

        if (!this.puedeEntregar()) {
            return;
        }

        const entregada = this.servicio.entregarResena(
            this.id,
            this.usuarioId,
            this.contenido()
        );

        if (entregada) {
            this.router.navigate(['/peer-to-peer/mis-trabajos']);
        } else {
            this.error.set('No se pudo entregar la reseña.');
        }
    }

}