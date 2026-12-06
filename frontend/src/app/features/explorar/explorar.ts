import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ObrasService } from '../../core/services/obras.service';

import { TarjetaObra } from '../../shared/components/tarjeta-obra/tarjeta-obra';

type OrdenObras = 'recientes' | 'vistas' | 'descargas';

@Component({
    selector: 'app-explorar',
    imports: [FormsModule, TarjetaObra],
    templateUrl: './explorar.html',
    styleUrl: './explorar.less'
})
export class Explorar {

    private servicioObras = inject(ObrasService);

    busqueda = signal('');
    categoria = signal('Todas');
    orden = signal<OrdenObras>('recientes');

    categorias = [
        'Todas',
        'Fotografía',
        'Ilustración',
        'Arte digital',
        'Pintura',
        'Dibujo',
        'Diseño gráfico',
        'Modelado 3D',
        'Otro'
    ];

    obras = computed(() => {

        let resultados = this.servicioObras.buscarObras(
            this.busqueda()
        );

        if (this.categoria() !== 'Todas') {

            resultados = resultados.filter(obra =>
                obra.categoria === this.categoria()
            );

        }

        const ordenadas = [...resultados];

        switch (this.orden()) {

            case 'vistas':

                return ordenadas.sort((a, b) =>
                    b.visualizaciones - a.visualizaciones
                );

            case 'descargas':

                return ordenadas.sort((a, b) =>
                    b.descargas - a.descargas
                );

            default:

                return ordenadas.sort((a, b) =>
                    new Date(b.fechaPublicacion).getTime() -
                    new Date(a.fechaPublicacion).getTime()
                );

        }

    });

    totalResultados = computed(() =>
        this.obras().length
    );

    limpiarFiltros(): void {

        this.busqueda.set('');
        this.categoria.set('Todas');
        this.orden.set('recientes');

    }

}