import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
    Observable,
    from,
    switchMap,
    throwError
} from 'rxjs';

import { SesionService } from './sesion.service';

import { ResultadoAnalisis } from '../models/analisis.model';

@Injectable({
    providedIn: 'root'
})
export class AnalisisService {

    private readonly http = inject(HttpClient);
    private readonly sesion = inject(SesionService);

    private readonly apiUrl =
        'http://127.0.0.1:3000/api/analisis';

    analizarObra(
        obraId: string
    ): Observable<ResultadoAnalisis> {

        return from(this.sesion.obtenerToken()).pipe(

            switchMap(token => {

                if (!token) {

                    return throwError(() =>
                        new Error('Se requiere autenticación.')
                    );

                }

                return this.http.post<ResultadoAnalisis>(

                    this.apiUrl,

                    { obraId },

                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }

                );

            })

        );

    }

}