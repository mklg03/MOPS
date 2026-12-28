import { Component, inject, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { SesionService } from '../../core/services/sesion.service';
import { CreditosService } from '../../core/services/creditos.service';

import {
    TipoMovimientoCredito
} from '../../core/models/movimiento-credito.model';

@Component({
    selector: 'app-tokens',
    imports: [DatePipe, RouterLink],
    templateUrl: './tokens.html',
    styleUrl: './tokens.less'
})
export class Tokens {

    private sesion = inject(SesionService);
    private servicioCreditos = inject(CreditosService);

    filtro = signal<'todos' | TipoMovimientoCredito>('todos');

    saldoDisponible = computed(() =>

        this.servicioCreditos.obtenerSaldo(
            this.sesion.usuarioId()
        )

    );

    creditosReservados = computed(() =>

        this.servicioCreditos.obtenerCreditosReservados(
            this.sesion.usuarioId()
        )

    );

    movimientos = computed(() =>

        this.servicioCreditos.obtenerMovimientos(
            this.sesion.usuarioId()
        )

    );

    creditosGanados = computed(() =>

        this.movimientos()
            .filter(movimiento =>
                movimiento.tipo === 'recompensa'
            )
            .reduce(
                (total, movimiento) => total + movimiento.cantidad,
                0
            )

    );

    creditosDevueltos = computed(() =>

        this.movimientos()
            .filter(movimiento =>
                movimiento.tipo === 'devolucion'
            )
            .reduce(
                (total, movimiento) => total + movimiento.cantidad,
                0
            )

    );

    totalMovimientos = computed(() =>
        this.movimientos().length
    );

    movimientosFiltrados = computed(() => {

        const filtro = this.filtro();

        if (filtro === 'todos') {
            return this.movimientos();
        }

        return this.movimientos().filter(
            movimiento => movimiento.tipo === filtro
        );

    });

    cambiarFiltro(
        filtro: 'todos' | TipoMovimientoCredito
    ): void {

        this.filtro.set(filtro);

    }

    obtenerNombreMovimiento(
        tipo: TipoMovimientoCredito
    ): string {

        switch (tipo) {

            case 'bienvenida':
                return 'Bonificación de bienvenida';

            case 'reserva':
                return 'Reserva de créditos';

            case 'recompensa':
                return 'Recompensa por evaluación';

            case 'devolucion':
                return 'Devolución de créditos';

        }

    }

    obtenerIconoMovimiento(
        tipo: TipoMovimientoCredito
    ): string {

        switch (tipo) {

            case 'bienvenida':
                return 'pi-gift';

            case 'reserva':
                return 'pi-lock';

            case 'recompensa':
                return 'pi-star';

            case 'devolucion':
                return 'pi-replay';

        }

    }
    ngOnInit(): void {

    void this.servicioCreditos.cargarCreditos();

}

}