const { randomUUID } = require('node:crypto');
const { admin, db } = require('../config/firebase');
const supabase = require('../config/supabase');

const BUCKET = 'Artworks';

const DURACION_URL = 300;

const EXTENSIONES = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
};

const obrasRef = db.collection('obras');

function errorServicio(mensaje, status) {

    const error = new Error(mensaje);
    error.status = status;

    return error;

}

// =====================================================
// REGISTRAR OBRA
// =====================================================

async function publicarObra(usuarioId, datos, archivo) {

    const usuarioDoc = await db
        .collection('usuarios')
        .doc(usuarioId)
        .get();

    if (!usuarioDoc.exists) {

        throw errorServicio(
            'El perfil del usuario no existe.',
            404
        );

    }

    const usuario = usuarioDoc.data();

    const obraId = randomUUID();

    const extension = EXTENSIONES[archivo.mimetype];

    const rutaArchivo =
        `${usuarioId}/${obraId}.${extension}`;

    const { error: errorSubida } = await supabase.storage
        .from(BUCKET)
        .upload(rutaArchivo, archivo.buffer, {
            contentType: archivo.mimetype,
            upsert: false,
            cacheControl: '60'
        });

    if (errorSubida) {

        console.error('Error de Supabase:', errorSubida);

        throw errorServicio(
            'No se pudo almacenar la imagen.',
            502
        );

    }

    const fecha = admin.firestore.Timestamp.now();

    const obra = {

        autorId: usuarioId,
        autorNombre: usuario.nombre,

        titulo: datos.titulo,
        descripcion: datos.descripcion,
        categoria: datos.categoria,
        etiquetas: datos.etiquetas,

        visibilidad: datos.visibilidad,

        rutaArchivo,
        tipoArchivo: archivo.mimetype,
        tamanoArchivo: archivo.size,

        fechaCreacion: fecha,

        fechaPublicacion:
            datos.visibilidad === 'publica'
                ? fecha
                : null,

        visualizaciones: 0,
        descargas: 0

    };

    try {

        await obrasRef.doc(obraId).set(obra);

    } catch (error) {

        console.error('Error al registrar obra:', error);

        try {

            const documento = await obrasRef.doc(obraId).get();

            if (documento.exists) {

                return await prepararObra(
                    documento.id,
                    documento.data()
                );

            }

            const { error: errorLimpieza } =
                await supabase.storage
                    .from(BUCKET)
                    .remove([rutaArchivo]);

            if (errorLimpieza) {

                console.error(
                    'Archivo pendiente de limpieza:',
                    rutaArchivo,
                    errorLimpieza
                );

            }

        } catch (errorLimpieza) {

            console.error(
                'No se pudo verificar el registro de la obra:',
                obraId,
                errorLimpieza
            );

        }

        throw errorServicio(
            'No se pudo registrar la obra.',
            500
        );

    }

    return await prepararObra(obraId, obra);

}

// =====================================================
// GENERAR URL TEMPORAL
// =====================================================

async function generarUrlFirmada(rutaArchivo) {

    if (!rutaArchivo) {
        return null;
    }

    const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(rutaArchivo, DURACION_URL);

    if (error) {

        console.error('Error al generar URL:', error);

        return null;

    }

    return data.signedUrl;

}

// =====================================================
// PREPARAR RESPUESTA PARA ANGULAR
// =====================================================

async function prepararObra(id, obra) {

    const imagen = await generarUrlFirmada(
        obra.rutaArchivo
    );

    return {

        id,

        autorId: obra.autorId,
        autorNombre: obra.autorNombre,

        titulo: obra.titulo,
        descripcion: obra.descripcion,

        imagen: imagen ?? '',

        categoria: obra.categoria,
        etiquetas: obra.etiquetas ?? [],

        visibilidad: obra.visibilidad,

        fechaCreacion:
            obra.fechaCreacion?.toDate().toISOString() ?? null,

        fechaPublicacion:
            obra.fechaPublicacion?.toDate().toISOString() ?? null,

        visualizaciones: obra.visualizaciones ?? 0,
        descargas: obra.descargas ?? 0

    };

}

// =====================================================
// OBTENER OBRAS PÚBLICAS
// =====================================================

async function obtenerObrasPublicas() {

    const resultado = await obrasRef
        .where('visibilidad', '==', 'publica')
        .get();

    const obras = await Promise.all(

        resultado.docs.map(documento =>

            prepararObra(
                documento.id,
                documento.data()
            )

        )

    );

    return obras.sort((a, b) =>

        new Date(b.fechaPublicacion ?? b.fechaCreacion) -
        new Date(a.fechaPublicacion ?? a.fechaCreacion)

    );

}

// =====================================================
// OBTENER OBRAS DEL PROPIETARIO
// =====================================================

async function obtenerMisObras(usuarioId) {

    const resultado = await obrasRef
        .where('autorId', '==', usuarioId)
        .get();

    const obras = await Promise.all(

        resultado.docs.map(documento =>

            prepararObra(
                documento.id,
                documento.data()
            )

        )

    );

    return obras.sort((a, b) =>

        new Date(b.fechaCreacion) -
        new Date(a.fechaCreacion)

    );

}

// =====================================================
// VERIFICAR ACCESO
// =====================================================

async function tieneAcceso(obraId, obra, usuarioId) {

    if (obra.autorId === usuarioId) {
        return true;
    }

    if (obra.visibilidad === 'publica') {
        return true;
    }

    if (!usuarioId) {
        return false;
    }

    const solicitudes = await db
        .collection('solicitudes')
        .where('obraId', '==', obraId)
        .get();

    return solicitudes.docs.some(documento => {

        const solicitud = documento.data();

        return (
            solicitud.autorId === obra.autorId &&
            solicitud.evaluadorId === usuarioId &&
            solicitud.estado === 'aceptada'
        );

    });

}

// =====================================================
// OBTENER OBRA POR ID
// =====================================================

async function obtenerPorId(obraId, usuarioId) {

    const documento = await obrasRef
        .doc(obraId)
        .get();

    if (!documento.exists) {

        throw errorServicio(
            'La obra no existe.',
            404
        );

    }

    const obra = documento.data();

    const acceso = await tieneAcceso(
        obraId,
        obra,
        usuarioId
    );

    if (!acceso) {

        throw errorServicio(
            'No tienes permiso para acceder a esta obra.',
            403
        );

    }

    return await prepararObra(
        documento.id,
        obra
    );

}

// =====================================================
// CAMBIAR VISIBILIDAD
// =====================================================

async function cambiarVisibilidad(
    obraId,
    usuarioId,
    visibilidad
) {

    if (!['privada', 'publica'].includes(visibilidad)) {

        throw errorServicio(
            'La visibilidad no es válida.',
            400
        );

    }

    const obraRef = obrasRef.doc(obraId);

    const obraActualizada = await db.runTransaction(
        async transaccion => {

            const documento = await transaccion.get(obraRef);

            if (!documento.exists) {

                throw errorServicio(
                    'La obra no existe.',
                    404
                );

            }

            const obra = documento.data();

            if (obra.autorId !== usuarioId) {

                throw errorServicio(
                    'Solo el propietario puede cambiar la visibilidad.',
                    403
                );

            }

            if (obra.visibilidad === visibilidad) {
                return obra;
            }

            const cambios = {

                visibilidad,

                fechaPublicacion:
                    visibilidad === 'publica'
                        ? admin.firestore.Timestamp.now()
                        : null

            };

            transaccion.update(obraRef, cambios);

            return {
                ...obra,
                ...cambios
            };

        }
    );

    return await prepararObra(
        obraId,
        obraActualizada
    );

}

// =====================================================
// REGISTRAR VISUALIZACIÓN
// =====================================================

async function registrarVisualizacion(
    obraId,
    usuarioId
) {

    const obraRef = obrasRef.doc(obraId);

    return await db.runTransaction(
        async transaccion => {

            const documento =
                await transaccion.get(obraRef);

            if (!documento.exists) {

                throw errorServicio(
                    'La obra no existe.',
                    404
                );

            }

            const obra = documento.data();

            const visualizaciones =
                obra.visualizaciones ?? 0;

            if (obra.autorId === usuarioId) {

                return visualizaciones;

            }

            let acceso =
                obra.visibilidad === 'publica';

            if (!acceso) {

                const consulta = db
                    .collection('solicitudes')
                    .where('obraId', '==', obraId);

                const solicitudes =
                    await transaccion.get(consulta);

                acceso = solicitudes.docs.some(
                    documento => {

                        const solicitud = documento.data();

                        return (
                            solicitud.autorId === obra.autorId &&
                            solicitud.evaluadorId === usuarioId &&
                            solicitud.estado === 'aceptada'
                        );

                    }
                );

            }

            if (!acceso) {

                throw errorServicio(
                    'No tienes permiso para acceder a esta obra.',
                    403
                );

            }

            const nuevoTotal = visualizaciones + 1;

            transaccion.update(obraRef, {

                visualizaciones: nuevoTotal

            });

            return nuevoTotal;

        }
    );

}
module.exports = {

    publicarObra,
    obtenerObrasPublicas,
    obtenerMisObras,
    obtenerPorId,
    cambiarVisibilidad,
    tieneAcceso,
    registrarVisualizacion

};