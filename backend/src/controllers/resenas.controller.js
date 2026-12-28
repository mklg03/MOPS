const resenasService =
    require('../services/resenas.service');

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
// RESEÑAS RECIBIDAS
// =====================================================

async function obtenerRecibidas(req, res) {

    try {

        const resenas =
            await resenasService.obtenerRecibidas(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            resenas

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// RESEÑAS ELABORADAS
// =====================================================

async function obtenerElaboradas(req, res) {

    try {

        const resenas =
            await resenasService.obtenerElaboradas(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            resenas

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// RESEÑAS POR OBRA
// =====================================================

async function obtenerPorObra(req, res) {

    try {

        const resenas =
            await resenasService.obtenerPorObra(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            resenas

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// RESEÑA POR SOLICITUD
// =====================================================

async function obtenerPorSolicitud(req, res) {

    try {

        const resena =
            await resenasService.obtenerPorSolicitud(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            resena

        });

    } catch (error) {

        return responderError(res, error);

    }

}

module.exports = {

    obtenerRecibidas,
    obtenerElaboradas,
    obtenerPorObra,
    obtenerPorSolicitud

};