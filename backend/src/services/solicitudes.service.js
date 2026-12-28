const { admin, db } = require('../config/firebase');
const creditosService = require('./creditos.service');

const usuariosRef = db.collection('usuarios');
const obrasRef = db.collection('obras');
const solicitudesRef = db.collection('solicitudes');
const resenasRef = db.collection('resenas');

const ASPECTOS_PERMITIDOS = [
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

function errorServicio(mensaje, status) {

    const error = new Error(mensaje);
    error.status = status;

    return error;

}

function obtenerSolicitud(documento) {

    if (!documento.exists) {

        throw errorServicio(
            'La solicitud no existe.',
            404
        );

    }

    return documento.data();

}

function prepararSolicitud(id, solicitud) {

    const resultado = {

        id,
        obraId: solicitud.obraId,
        autorId: solicitud.autorId,
        autorNombre: solicitud.autorNombre,
        titulo: solicitud.titulo,
        descripcion: solicitud.descripcion,
        aspectos: solicitud.aspectos,
        recompensa: solicitud.recompensa,
        estado: solicitud.estado

    };

    if (solicitud.evaluadorId) {

        resultado.evaluadorId = solicitud.evaluadorId;

    }

    return resultado;

}

// =====================================================
// CREAR SOLICITUD
// =====================================================

async function crearSolicitud(autorId, datos) {

    const { obraId, descripcion, aspectos } = datos;

    if (
        typeof obraId !== 'string' ||
        !obraId.trim() ||
        obraId.includes('/') ||
        typeof descripcion !== 'string' ||
        descripcion.trim().length < 20 ||
        descripcion.trim().length > 5000 ||
        !Array.isArray(aspectos) ||
        aspectos.length < 1 ||
        aspectos.length > 3
    ) {

        throw errorServicio(
            'Los datos de la solicitud no son válidos.',
            400
        );

    }

    if (
        new Set(aspectos).size !== aspectos.length ||
        !aspectos.every(aspecto =>
            ASPECTOS_PERMITIDOS.includes(aspecto)
        )
    ) {

        throw errorServicio(
            'Los aspectos seleccionados no son válidos.',
            400
        );

    }

    const solicitudRef = solicitudesRef.doc();

    const recompensa = aspectos.length;

    return await db.runTransaction(
        async transaccion => {

            const documentoAutor = await transaccion.get(
                usuariosRef.doc(autorId)
            );

            const documentoObra = await transaccion.get(
                obrasRef.doc(obraId)
            );

            if (!documentoAutor.exists) {

                throw errorServicio(
                    'El usuario no existe.',
                    404
                );

            }

            if (!documentoObra.exists) {

                throw errorServicio(
                    'La obra no existe.',
                    404
                );

            }

            const autor = documentoAutor.data();
            const obra = documentoObra.data();

            if (obra.autorId !== autorId) {

                throw errorServicio(
                    'Solo puedes solicitar evaluaciones de tus propias obras.',
                    403
                );

            }

            const solicitud = {

                obraId,
                autorId,
                autorNombre: autor.nombre,
                titulo: obra.titulo,
                descripcion: descripcion.trim(),
                aspectos: [...aspectos],
                recompensa,
                estado: 'disponible',

                fechaCreacion:
                    admin.firestore.Timestamp.now()

            };

            const saldoDisponible =
                creditosService.reservarCreditos(
                    transaccion,
                    documentoAutor,
                    solicitudRef.id,
                    recompensa
                );

            transaccion.create(
                solicitudRef,
                solicitud
            );

            return {

                solicitud: prepararSolicitud(
                    solicitudRef.id,
                    solicitud
                ),

                saldoDisponible

            };

        }
    );

}

// =====================================================
// OBTENER SOLICITUDES DISPONIBLES
// =====================================================

async function obtenerDisponibles(usuarioId) {

    const resultado = await solicitudesRef
        .where('estado', '==', 'disponible')
        .get();

    return resultado.docs

        .filter(documento =>
            documento.data().autorId !== usuarioId
        )

        .map(documento =>
            prepararSolicitud(
                documento.id,
                documento.data()
            )
        );

}

// =====================================================
// OBTENER MIS SOLICITUDES
// =====================================================

async function obtenerMisSolicitudes(usuarioId) {

    const resultado = await solicitudesRef
        .where('autorId', '==', usuarioId)
        .get();

    return resultado.docs.map(documento =>

        prepararSolicitud(
            documento.id,
            documento.data()
        )

    );

}

// =====================================================
// OBTENER MIS TRABAJOS
// =====================================================

async function obtenerMisTrabajos(usuarioId) {

    const resultado = await solicitudesRef
        .where('evaluadorId', '==', usuarioId)
        .get();

    return resultado.docs.map(documento =>

        prepararSolicitud(
            documento.id,
            documento.data()
        )

    );

}

// =====================================================
// CONSULTAR SOLICITUD INDIVIDUAL
// =====================================================

async function obtenerPorId(id, usuarioId) {

    const documento = await solicitudesRef
        .doc(id)
        .get();

    const solicitud = obtenerSolicitud(documento);

    const acceso =

        solicitud.estado === 'disponible' ||

        solicitud.autorId === usuarioId ||

        solicitud.evaluadorId === usuarioId;

    if (!acceso) {

        throw errorServicio(
            'No tienes permiso para consultar esta solicitud.',
            403
        );

    }

    return prepararSolicitud(
        documento.id,
        solicitud
    );

}

// =====================================================
// ACEPTAR SOLICITUD
// =====================================================

async function aceptarSolicitud(id, evaluadorId) {

    const solicitudRef = solicitudesRef.doc(id);

    return await db.runTransaction(
        async transaccion => {

            const documento = await transaccion.get(
                solicitudRef
            );

            const documentoEvaluador = await transaccion.get(
                usuariosRef.doc(evaluadorId)
            );

            const solicitud = obtenerSolicitud(documento);

            if (!documentoEvaluador.exists) {

                throw errorServicio(
                    'El evaluador no existe.',
                    404
                );

            }

            if (solicitud.autorId === evaluadorId) {

                throw errorServicio(
                    'No puedes aceptar tu propia solicitud.',
                    403
                );

            }

            if (solicitud.estado !== 'disponible') {

                throw errorServicio(
                    'La solicitud ya no está disponible.',
                    409
                );

            }

            const cambios = {

                estado: 'aceptada',

                evaluadorId,

                fechaAceptacion:
                    admin.firestore.Timestamp.now()

            };

            transaccion.update(
                solicitudRef,
                cambios
            );

            return prepararSolicitud(id, {

                ...solicitud,
                ...cambios

            });

        }
    );

}

// =====================================================
// ENTREGAR RESEÑA
// =====================================================

async function entregarResena(
    id,
    evaluadorId,
    datos
) {

    const { contenido, valoraciones } = datos;

    if (
        typeof contenido !== 'string' ||
        contenido.trim().length < 50 ||
        contenido.trim().length > 10000 ||
        !Array.isArray(valoraciones)
    ) {

        throw errorServicio(
            'Los datos de la reseña no son válidos.',
            400
        );

    }

    const solicitudRef = solicitudesRef.doc(id);

    // Una única reseña por solicitud.

    const resenaRef = resenasRef.doc(id);

    return await db.runTransaction(
        async transaccion => {

            const documento = await transaccion.get(
                solicitudRef
            );

            const documentoResena = await transaccion.get(
                resenaRef
            );

            const solicitud = obtenerSolicitud(documento);

            if (solicitud.evaluadorId !== evaluadorId) {

                throw errorServicio(
                    'No eres el evaluador de esta solicitud.',
                    403
                );

            }

            if (
                solicitud.estado !== 'aceptada' ||
                documentoResena.exists
            ) {

                throw errorServicio(
                    'La reseña ya fue entregada o la solicitud no está activa.',
                    409
                );

            }

            if (
                valoraciones.length !==
                solicitud.aspectos.length
            ) {

                throw errorServicio(
                    'Debes valorar todos los aspectos solicitados.',
                    400
                );

            }

            const valoracionesValidas = valoraciones.every(
                valoracion =>

                    valoracion !== null &&

                    typeof valoracion === 'object' &&

                    solicitud.aspectos.includes(
                        valoracion.aspecto
                    ) &&

                    typeof valoracion.puntuacion === 'number' &&

                    Number.isInteger(
                        valoracion.puntuacion * 2
                    ) &&

                    valoracion.puntuacion >= 1 &&

                    valoracion.puntuacion <= 5
            );

            if (!valoracionesValidas) {

                throw errorServicio(
                    'Las valoraciones no son válidas.',
                    400
                );

            }

            const aspectosValorados = new Set(
                valoraciones.map(
                    valoracion => valoracion.aspecto
                )
            );

            if (
                aspectosValorados.size !==
                valoraciones.length
            ) {

                throw errorServicio(
                    'No puedes valorar un aspecto más de una vez.',
                    400
                );

            }

            const fechaCreacion =
                admin.firestore.Timestamp.now();

            const resena = {

                solicitudId: id,
                obraId: solicitud.obraId,
                autorId: solicitud.autorId,
                evaluadorId,

                contenido: contenido.trim(),

                aspectos: [...solicitud.aspectos],

                valoraciones: valoraciones.map(
                    valoracion => ({

                        aspecto: valoracion.aspecto,
                        puntuacion: valoracion.puntuacion

                    })
                ),

                fechaCreacion

            };

            transaccion.create(
                resenaRef,
                resena
            );

            transaccion.update(solicitudRef, {

                estado: 'entregada',

                fechaEntrega: fechaCreacion

            });

            return {

                solicitud: prepararSolicitud(id, {

                    ...solicitud,

                    estado: 'entregada'

                }),

                resena: {

                    id: resenaRef.id,

                    ...resena,

                    fechaCreacion:
                        fechaCreacion.toDate().toISOString()

                }

            };

        }
    );

}

// =====================================================
// COMPLETAR SOLICITUD
// =====================================================

async function completarSolicitud(id, autorId) {

    const solicitudRef = solicitudesRef.doc(id);

    return await db.runTransaction(
        async transaccion => {

            const documento = await transaccion.get(
                solicitudRef
            );

            const solicitud = obtenerSolicitud(documento);

            if (solicitud.autorId !== autorId) {

                throw errorServicio(
                    'Solo el autor puede confirmar la recepción.',
                    403
                );

            }

            if (
                solicitud.estado !== 'entregada' ||
                !solicitud.evaluadorId
            ) {

                throw errorServicio(
                    'La solicitud no puede completarse.',
                    409
                );

            }

            const documentoResena = await transaccion.get(
                resenasRef.doc(id)
            );

            const documentoEvaluador = await transaccion.get(
                usuariosRef.doc(solicitud.evaluadorId)
            );

            if (!documentoResena.exists) {

                throw errorServicio(
                    'No existe una reseña para esta solicitud.',
                    409
                );

            }

            const resena = documentoResena.data();

            if (
                resena.solicitudId !== id ||
                resena.obraId !== solicitud.obraId ||
                resena.autorId !== autorId ||
                resena.evaluadorId !== solicitud.evaluadorId
            ) {

                throw errorServicio(
                    'La reseña no corresponde a la solicitud.',
                    409
                );

            }

            creditosService.transferirRecompensa(

                transaccion,

                documentoEvaluador,

                id,

                solicitud

            );

            transaccion.update(solicitudRef, {

                estado: 'completada',

                fechaFinalizacion:
                    admin.firestore.Timestamp.now()

            });

            return prepararSolicitud(id, {

                ...solicitud,

                estado: 'completada'

            });

        }
    );

}

// =====================================================
// CANCELAR SOLICITUD
// =====================================================

async function cancelarSolicitud(id, autorId) {

    const solicitudRef = solicitudesRef.doc(id);

    return await db.runTransaction(
        async transaccion => {

            const documento = await transaccion.get(
                solicitudRef
            );

            const documentoAutor = await transaccion.get(
                usuariosRef.doc(autorId)
            );

            const solicitud = obtenerSolicitud(documento);

            if (solicitud.autorId !== autorId) {

                throw errorServicio(
                    'No puedes cancelar esta solicitud.',
                    403
                );

            }

            if (solicitud.estado !== 'disponible') {

                throw errorServicio(
                    'Solo puedes cancelar solicitudes disponibles.',
                    409
                );

            }

            const saldoDisponible =
                creditosService.devolverCreditos(

                    transaccion,

                    documentoAutor,

                    id,

                    solicitud

                );

            transaccion.update(solicitudRef, {

                estado: 'cancelada',

                fechaCancelacion:
                    admin.firestore.Timestamp.now()

            });

            return {

                solicitud: prepararSolicitud(id, {

                    ...solicitud,

                    estado: 'cancelada'

                }),

                saldoDisponible

            };

        }
    );

}

module.exports = {

    crearSolicitud,
    obtenerDisponibles,
    obtenerMisSolicitudes,
    obtenerMisTrabajos,
    obtenerPorId,
    aceptarSolicitud,
    entregarResena,
    completarSolicitud,
    cancelarSolicitud

};