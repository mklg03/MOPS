const descargasService = require('../services/descargas.service');

// =====================================================
// MANEJO DE ERRORES
// =====================================================

function responderError(res, error) {

    console.error(error);

    return res.status(error.status || 500).json({

        success: false,

        error: error.status
            ? error.message
            : 'Ocurrió un error interno en el servidor.'

    });

}

// =====================================================
// DESCARGAR OBRA
// =====================================================

async function descargarObra(req, res) {

    try {

        const resultado =
            await descargasService.descargarObra(
                req.params.obraId,
                req.usuario.id
            );

        return res.status(201).json({

            success: true,

            ...resultado

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// OBTENER MIS DESCARGAS
// =====================================================

async function obtenerMisDescargas(req, res) {

    try {

        const descargas =
            await descargasService.obtenerMisDescargas(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,

            descargas

        });

    } catch (error) {

        return responderError(res, error);

    }

}

module.exports = {

    descargarObra,
    obtenerMisDescargas

};