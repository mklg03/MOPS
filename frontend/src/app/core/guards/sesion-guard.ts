import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SesionService } from '../services/sesion.service';

export const sesionGuard: CanActivateFn = async () => {

    const sesion = inject(SesionService);
    const router = inject(Router);

    await sesion.esperarInicializacion();

    if (sesion.autenticado()) {
        return true;
    }

    return router.createUrlTree(['/sesion']);

};