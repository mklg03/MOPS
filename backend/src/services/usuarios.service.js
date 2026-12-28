const { admin, db } = require('../config/firebase');

const CREDITOS_INICIALES = 3;

async function crearPerfil(usuarioId, nombre, correo) {

    const usuarioRef = db.collection('usuarios').doc(usuarioId);

    const movimientoRef = db.collection('historial_tokens').doc();

    return await db.runTransaction(async (transaccion) => {

        const documento = await transaccion.get(usuarioRef);

        // Evitar duplicar perfiles y créditos de bienvenida.
        if (documento.exists) {
            return {
                id: documento.id,
                ...documento.data()
            };
        }

        const fecha = admin.firestore.Timestamp.now();

        const usuario = {
            nombre: nombre.trim(),
            correo: correo.trim().toLowerCase(),
            tokens: CREDITOS_INICIALES,
            fechaCreacion: fecha
        };

        const movimiento = {
            usuarioId,
            tipo: 'bienvenida',
            cantidad: CREDITOS_INICIALES,
            saldoAnterior: 0,
            saldoPosterior: CREDITOS_INICIALES,
            descripcion: 'Créditos iniciales de bienvenida',
            fecha
        };

        transaccion.set(usuarioRef, usuario);
        transaccion.set(movimientoRef, movimiento);

        return {
            id: usuarioId,
            ...usuario
        };
    });
}

async function obtenerPerfil(usuarioId) {

    const documento = await db
        .collection('usuarios')
        .doc(usuarioId)
        .get();

    if (!documento.exists) {
        return null;
    }

    return {
        id: documento.id,
        ...documento.data()
    };
}

module.exports = {
    crearPerfil,
    obtenerPerfil
};