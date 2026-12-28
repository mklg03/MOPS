const { db } = require('../config/firebase');

const obrasRef = db.collection('obras');
const resenasRef = db.collection('resenas');
const solicitudesRef = db.collection('solicitudes');

const SERVICIO_SEMANTICO_URL =
    process.env.SERVICIO_SEMANTICO_URL ||
    'http://127.0.0.1:8000';

function errorServicio(mensaje, status) {

    const error = new Error(mensaje);
    error.status = status;

    return error;

}

async function analizarObra(obraId, usuarioId) {

    const documentoObra = await obrasRef
        .doc(obraId)
        .get();

    if (!documentoObra.exists) {

        throw errorServicio(
            'La obra no existe.',
            404
        );

    }

    const obra = documentoObra.data();

    if (obra.autorId !== usuarioId) {

        throw errorServicio(
            'Solo el autor puede analizar las reseñas de esta obra.',
            403
        );

    }

    const [resultadoResenas, resultadoSolicitudes] =
        await Promise.all([

            resenasRef
                .where('obraId', '==', obraId)
                .get(),

            solicitudesRef
                .where('obraId', '==', obraId)
                .get()

        ]);

    const solicitudesCompletadas = new Map();

    for (const documento of resultadoSolicitudes.docs) {

        const solicitud = documento.data();

        if (
            solicitud.estado === 'completada' &&
            solicitud.autorId === usuarioId
        ) {

            solicitudesCompletadas.set(
                documento.id,
                solicitud
            );

        }

    }

    const resenas = resultadoResenas.docs

        .filter(documento => {

            const resena = documento.data();

            const solicitud = solicitudesCompletadas.get(
                resena.solicitudId
            );

            return !!solicitud &&
                resena.autorId === usuarioId &&
                resena.evaluadorId === solicitud.evaluadorId;

        })

        .map(documento => {

            const resena = documento.data();

            return {

                id: documento.id,
                contenido: resena.contenido,
                valoraciones: resena.valoraciones

            };

        });

    if (resenas.length === 0) {

        throw errorServicio(
            'La obra no tiene reseñas confirmadas para analizar.',
            409
        );

    }

    if (resenas.length > 200) {

        throw errorServicio(
            'El análisis admite un máximo de 200 reseñas por obra.',
            422
        );

    }

    let respuesta;
    let resultado;

    try {

        respuesta = await fetch(
            `${SERVICIO_SEMANTICO_URL}/api/analisis`,
            {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    obraId,
                    resenas
                }),

                signal: AbortSignal.timeout(300000)

            }
        );

        resultado = await respuesta.json();

    } catch (error) {

        console.error(
            'Error de comunicación con el servicio semántico:',
            error
        );

        if (
            error.name === 'TimeoutError' ||
            error.name === 'AbortError'
        ) {

            throw errorServicio(
                'El análisis superó el tiempo máximo de procesamiento.',
                504
            );

        }

        throw errorServicio(
            'No se pudo conectar con el servicio semántico.',
            503
        );

    }

    if (!respuesta.ok) {

        console.error(
            'Error del servicio semántico:',
            resultado
        );

        throw errorServicio(
            'No se pudieron procesar las reseñas.',
            502
        );

    }

    return resultado;

}

module.exports = {

    analizarObra

};