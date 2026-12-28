const { db } = require('../config/firebase');

const resenasRef = db.collection('resenas');
const obrasRef = db.collection('obras');
const usuariosRef = db.collection('usuarios');

function errorServicio(mensaje, status) {

    const error = new Error(mensaje);
    error.status = status;

    return error;

}
function prepararResena(documento, evaluadorNombre) {

    const resena = documento.data();

    return {

        id: documento.id,

        solicitudId: resena.solicitudId,
        obraId: resena.obraId,

        autorId: resena.autorId,
        evaluadorId: resena.evaluadorId,
        evaluadorNombre,

        contenido: resena.contenido,

        aspectos: resena.aspectos,

        valoraciones: resena.valoraciones,

        fechaCreacion: resena.fechaCreacion
            .toDate()
            .toISOString()

    };

}
async function prepararListado(resultado) {

    const evaluadoresIds = [...new Set(

        resultado.docs.map(
            documento => documento.data().evaluadorId
        )

    )];

    const nombres = new Map();

    if (evaluadoresIds.length > 0) {

        const documentos = await db.getAll(

            ...evaluadoresIds.map(
                id => usuariosRef.doc(id)
            )

        );

        for (const documento of documentos) {

            nombres.set(
                documento.id,
                documento.data()?.nombre || 'Usuario no disponible'
            );

        }

    }

    return resultado.docs

        .map(documento =>

            prepararResena(
                documento,
                nombres.get(documento.data().evaluadorId) ||
                'Usuario no disponible'
            )

        )

        .sort((a, b) =>
            b.fechaCreacion.localeCompare(a.fechaCreacion)
        );

}

// =====================================================
// RESEÑAS RECIBIDAS
// =====================================================

async function obtenerRecibidas(usuarioId) {

    const resultado = await resenasRef
        .where('autorId', '==', usuarioId)
        .get();

    return prepararListado(resultado);

}

// =====================================================
// RESEÑAS ELABORADAS
// =====================================================

async function obtenerElaboradas(usuarioId) {

    const resultado = await resenasRef
        .where('evaluadorId', '==', usuarioId)
        .get();

    return prepararListado(resultado);

}

// =====================================================
// RESEÑAS POR OBRA
// =====================================================

async function obtenerPorObra(obraId, usuarioId) {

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
            'Solo el autor puede consultar las reseñas de esta obra.',
            403
        );

    }

    const resultado = await resenasRef
        .where('obraId', '==', obraId)
        .get();

    return prepararListado(resultado);

}

// =====================================================
// RESEÑA POR SOLICITUD
// =====================================================

async function obtenerPorSolicitud(
    solicitudId,
    usuarioId
) {

    const documento = await resenasRef
        .doc(solicitudId)
        .get();

    if (!documento.exists) {

        throw errorServicio(
            'La reseña no existe.',
            404
        );

    }

    const resena = documento.data();

    if (
        resena.autorId !== usuarioId &&
        resena.evaluadorId !== usuarioId
    ) {

        throw errorServicio(
            'No tienes permiso para consultar esta reseña.',
            403
        );

    }

   const documentoEvaluador = await usuariosRef
    .doc(resena.evaluadorId)
    .get();

const evaluadorNombre =
    documentoEvaluador.data()?.nombre ||
    'Usuario no disponible';

return prepararResena(documento, evaluadorNombre);

}

module.exports = {

    obtenerRecibidas,
    obtenerElaboradas,
    obtenerPorObra,
    obtenerPorSolicitud

};