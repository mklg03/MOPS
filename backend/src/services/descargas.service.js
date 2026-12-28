const { admin, db } = require('../config/firebase');
const supabase = require('../config/supabase');

const BUCKET = 'Artworks';
const DURACION_URL = 300;

const obrasRef = db.collection('obras');
const descargasRef = db.collection('descargas');

function errorServicio(mensaje, status) {

    const error = new Error(mensaje);

    error.status = status;

    return error;

}

// =====================================================
// VERIFICAR PERMISOS
// =====================================================

async function verificarAcceso(
    transaccion,
    obraId,
    obra,
    usuarioId
) {

    if (
        obra.autorId === usuarioId ||
        obra.visibilidad === 'publica'
    ) {

        return true;

    }

    const consulta = db
        .collection('solicitudes')
        .where('obraId', '==', obraId);

    const solicitudes =
        await transaccion.get(consulta);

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
// GENERAR NOMBRE DEL ARCHIVO
// =====================================================

function obtenerNombreArchivo(obra) {

    const extensiones = {

        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'

    };

    const extension =
        extensiones[obra.tipoArchivo];

    if (!extension) {

        throw errorServicio(
            'El formato del archivo no es válido.',
            400
        );

    }

    const titulo = obra.titulo
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
        .trim()
        .slice(0, 100);

    return `${titulo || 'obra'}.${extension}`;

}

// =====================================================
// REGISTRAR DESCARGA
// =====================================================

async function descargarObra(obraId, usuarioId) {

    const obraRef = obrasRef.doc(obraId);

    const descargaRef = descargasRef.doc();

    // Primera comprobación de acceso.

    const obraAutorizada = await db.runTransaction(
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

            const acceso = await verificarAcceso(
                transaccion,
                obraId,
                obra,
                usuarioId
            );

            if (!acceso) {

                throw errorServicio(
                    'No tienes permiso para descargar esta obra.',
                    403
                );

            }

            if (!obra.rutaArchivo) {

                throw errorServicio(
                    'El archivo no está disponible.',
                    404
                );

            }

            return obra;

        }
    );

    const nombreArchivo =
        obtenerNombreArchivo(obraAutorizada);

    // Generar URL de descarga fuera de la transacción.

    const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(
            obraAutorizada.rutaArchivo,
            DURACION_URL,
            {
                download: nombreArchivo
            }
        );

    if (error || !data?.signedUrl) {

        console.error(
            'Error al preparar descarga:',
            error
        );

        throw errorServicio(
            'No se pudo preparar el archivo.',
            502
        );

    }

    // Confirmar permisos y registrar la descarga.

    const resultado = await db.runTransaction(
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

            const acceso = await verificarAcceso(
                transaccion,
                obraId,
                obra,
                usuarioId
            );

            if (!acceso) {

                throw errorServicio(
                    'Ya no tienes permiso para descargar esta obra.',
                    403
                );

            }

            if (
                obra.rutaArchivo !==
                obraAutorizada.rutaArchivo
            ) {

                throw errorServicio(
                    'El archivo ha cambiado. Intenta nuevamente.',
                    409
                );

            }

            const fechaDescarga =
                admin.firestore.Timestamp.now();

            const descarga = {

                usuarioId,
                obraId,
                fechaDescarga

            };

            const totalDescargas =
                (obra.descargas ?? 0) + 1;

            transaccion.set(
                descargaRef,
                descarga
            );

            transaccion.update(obraRef, {

                descargas: totalDescargas

            });

            return {

                descarga: {

                    id: descargaRef.id,
                    usuarioId,
                    obraId,

                    fechaDescarga:
                        fechaDescarga.toDate().toISOString()

                },

                totalDescargas

            };

        }
    );

    return {

        ...resultado,

        urlDescarga: data.signedUrl,

        nombreArchivo

    };

}

// =====================================================
// OBTENER HISTORIAL
// =====================================================

async function obtenerMisDescargas(usuarioId) {

    const resultado = await descargasRef
        .where('usuarioId', '==', usuarioId)
        .get();

    return resultado.docs
        .map(documento => {

            const descarga = documento.data();

            return {

                id: documento.id,

                usuarioId: descarga.usuarioId,

                obraId: descarga.obraId,

                fechaDescarga:
                    descarga.fechaDescarga
                        .toDate()
                        .toISOString()

            };

        })
        .sort((a, b) =>

            b.fechaDescarga.localeCompare(
                a.fechaDescarga
            )

        );

}

module.exports = {

    descargarObra,
    obtenerMisDescargas

};