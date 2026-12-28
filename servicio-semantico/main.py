
from fastapi import FastAPI, HTTPException


from pydantic import BaseModel, Field

import logging

from analisis import analizar_resenas


# Configuracion de la API

app = FastAPI(
    title='MOPS - Servicio de Analisis Semantico',
    description=(
        'Servicio de procesamiento semantico y '
        'analitica de resenas de obras visuales.'
    ),
    version='1.0.0'
)

logger = logging.getLogger(__name__)





# Modelos de entrada

class ValoracionEntrada(BaseModel):

    aspecto: str = Field(
        min_length=1,
        max_length=100
    )

    puntuacion: float = Field(
        ge=1,
        le=5
    )


class ResenaEntrada(BaseModel):

    id: str = Field(
        min_length=1,
        max_length=100
    )

    contenido: str = Field(
        min_length=1,
        max_length=10000
    )

    valoraciones: list[ValoracionEntrada] = Field(
        min_length=1,
        max_length=3
    )


class SolicitudAnalisis(BaseModel):

    obraId: str = Field(
        min_length=1,
        max_length=100
    )

    resenas: list[ResenaEntrada] = Field(
        max_length=200
    )


# Verificacion del servicio

@app.get('/')
def verificar_servicio():

    return {
        'servicio': 'MOPS - Analisis semantico',
        'estado': 'activo',
        'version': '1.0.0'
    }


# Procesamiento integral de resenas

@app.post('/api/analisis')
def procesar_analisis(solicitud: SolicitudAnalisis):

    try:

        obra_id = solicitud.obraId.strip()

        if not obra_id:
            raise ValueError(
                'El identificador de la obra no puede estar vacio.'
            )

        resenas = [
            resena.model_dump()
            for resena in solicitud.resenas
        ]

        resultado = analizar_resenas(resenas)

        return {
            'obraId': obra_id,
            **resultado
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    except Exception as error:

        logger.exception(
            'Error durante el procesamiento semantico'
        )

        raise HTTPException(
            status_code=500,
            detail=(
                'Ocurrio un error durante '
                'el procesamiento de las resenas.'
            )
        ) from error
