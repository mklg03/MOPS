const { admin, db } = require('../config/firebase');

const usuariosRef = db.collection('usuarios');
const solicitudesRef = db.collection('solicitudes');
const movimientosRef = db.collection('historial_tokens');

const ESTADOS_RESERVADOS = [
    'disponible',
    'aceptada',
    'entregada'
];

function errorServicio(mensaje, status) {

    const error = new Error(mensaje);

    error.status = status;

    return error;

}

// =====================================================
// VALIDAR CANTIDAD
// =====================================================

function validarCantidad(cantidad) {

    if (
        !Number.isSafeInteger(cantidad) ||
        cantidad < 1 ||
        cantidad > 3
    ) {

        throw errorServicio(
            'La cantidad de créditos no es válida.',
            400
        );

    }

}

// =====================================================
// OBTENER SALDO
// =====================================================

function obtenerSaldoDocumento(documento) {

    if (!documento.exists) {

        throw errorServicio(
            'El usuario no existe.',
            404
        );

    }

    const saldo = documento.data().tokens;

    if (
        !Number.isSafeInteger(saldo) ||
        saldo < 0
    ) {

        throw errorServicio(
            'El saldo del usuario no es válido.',
            500
        );

    }

    return saldo;

}

// =====================================================
// REGISTRAR MOVIMIENTO
// =====================================================

function registrarMovimiento(
    transaccion,
    usuarioId,
    tipo,
    cantidad,
    saldoAnterior,
    saldoPosterior,
    descripcion,
    solicitudId
) {

    const movimientoRef = movimientosRef.doc();

    const movimiento = {

        usuarioId,
        tipo,
        cantidad,
        saldoAnterior,
        saldoPosterior,
        descripcion,

        fecha: admin.firestore.Timestamp.now()

    };

    if (solicitudId) {

        movimiento.solicitudId = solicitudId;

    }

    transaccion.create(
        movimientoRef,
        movimiento
    );

}

// =====================================================
// RESERVAR CRÉDITOS
// =====================================================

function reservarCreditos(
    transaccion,
    documentoAutor,
    solicitudId,
    cantidad
) {

    validarCantidad(cantidad);

    const saldoAnterior =
        obtenerSaldoDocumento(documentoAutor);

    if (saldoAnterior < cantidad) {

        throw errorServicio(
            'No tienes créditos suficientes.',
            409
        );

    }

    const saldoPosterior =
        saldoAnterior - cantidad;

    transaccion.update(documentoAutor.ref, {

        tokens: saldoPosterior

    });

    registrarMovimiento(

        transaccion,

        documentoAutor.id,

        'reserva',

        -cantidad,

        saldoAnterior,

        saldoPosterior,

        'Reserva de créditos para solicitud de retroalimentación',

        solicitudId

    );

    return saldoPosterior;

}

// =====================================================
// TRANSFERIR RECOMPENSA
// =====================================================

function transferirRecompensa(
    transaccion,
    documentoEvaluador,
    solicitudId,
    solicitud
) {

    validarCantidad(solicitud.recompensa);

    if (
        solicitud.estado !== 'entregada' ||
        solicitud.evaluadorId !== documentoEvaluador.id ||
        solicitud.autorId === documentoEvaluador.id
    ) {

        throw errorServicio(
            'No se puede transferir esta recompensa.',
            409
        );

    }

    const saldoAnterior =
        obtenerSaldoDocumento(documentoEvaluador);

    const saldoPosterior =
        saldoAnterior + solicitud.recompensa;

    if (!Number.isSafeInteger(saldoPosterior)) {

        throw errorServicio(
            'El saldo resultante no es válido.',
            500
        );

    }

    transaccion.update(documentoEvaluador.ref, {

        tokens: saldoPosterior

    });

    registrarMovimiento(

        transaccion,

        documentoEvaluador.id,

        'recompensa',

        solicitud.recompensa,

        saldoAnterior,

        saldoPosterior,

        'Recompensa por evaluación completada',

        solicitudId

    );

    return saldoPosterior;

}

// =====================================================
// DEVOLVER CRÉDITOS
// =====================================================

function devolverCreditos(
    transaccion,
    documentoAutor,
    solicitudId,
    solicitud
) {

    validarCantidad(solicitud.recompensa);

    if (
        solicitud.estado !== 'disponible' ||
        solicitud.autorId !== documentoAutor.id
    ) {

        throw errorServicio(
            'No se pueden devolver estos créditos.',
            409
        );

    }

    const saldoAnterior =
        obtenerSaldoDocumento(documentoAutor);

    const saldoPosterior =
        saldoAnterior + solicitud.recompensa;

    if (!Number.isSafeInteger(saldoPosterior)) {

        throw errorServicio(
            'El saldo resultante no es válido.',
            500
        );

    }

    transaccion.update(documentoAutor.ref, {

        tokens: saldoPosterior

    });

    registrarMovimiento(

        transaccion,

        documentoAutor.id,

        'devolucion',

        solicitud.recompensa,

        saldoAnterior,

        saldoPosterior,

        'Devolución de créditos por solicitud cancelada',

        solicitudId

    );

    return saldoPosterior;

}

// =====================================================
// OBTENER MOVIMIENTOS
// =====================================================

async function obtenerMovimientos(usuarioId) {

    const resultado = await movimientosRef
        .where('usuarioId', '==', usuarioId)
        .get();

    return resultado.docs
        .map(documento => {

            const movimiento = documento.data();

            return {

                id: documento.id,

                ...movimiento,

                fecha: movimiento.fecha
                    .toDate()
                    .toISOString()

            };

        })
        .sort((a, b) =>

            b.fecha.localeCompare(a.fecha)

        );

}

// =====================================================
// OBTENER RESUMEN ECONÓMICO
// =====================================================

async function obtenerResumen(usuarioId) {

    return await db.runTransaction(
        async transaccion => {

            const documento = await transaccion.get(
                usuariosRef.doc(usuarioId)
            );

            const saldoDisponible =
                obtenerSaldoDocumento(documento);

            const consulta = solicitudesRef
                .where('autorId', '==', usuarioId);

            const solicitudes =
                await transaccion.get(consulta);

            const creditosReservados = solicitudes.docs

                .map(documento => documento.data())

                .filter(solicitud =>
                    ESTADOS_RESERVADOS.includes(
                        solicitud.estado
                    )
                )

                .reduce((total, solicitud) => {

                    validarCantidad(
                        solicitud.recompensa
                    );

                    return total + solicitud.recompensa;

                }, 0);

            return {

                saldoDisponible,
                creditosReservados

            };

        }
    );

}

module.exports = {

    reservarCreditos,
    transferirRecompensa,
    devolverCreditos,
    obtenerMovimientos,
    obtenerResumen

};