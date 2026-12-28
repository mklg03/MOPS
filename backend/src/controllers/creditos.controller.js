const creditosService = require('../services/creditos.service');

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
// OBTENER RESUMEN
// =====================================================

async function obtenerResumen(req, res) {

    try {

        const resumen =
            await creditosService.obtenerResumen(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,

            ...resumen

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// OBTENER MOVIMIENTOS
// =====================================================

async function obtenerMovimientos(req, res) {

    try {

        const movimientos =
            await creditosService.obtenerMovimientos(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,

            movimientos

        });

    } catch (error) {

        return responderError(res, error);

    }

}

module.exports = {

    obtenerResumen,
    obtenerMovimientos

};