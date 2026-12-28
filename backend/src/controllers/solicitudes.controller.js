const solicitudesService =
    require('../services/solicitudes.service');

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
// CREAR SOLICITUD
// =====================================================

async function crearSolicitud(req, res) {

    try {

        const resultado =
            await solicitudesService.crearSolicitud(
                req.usuario.id,
                req.body || {}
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
// SOLICITUDES DISPONIBLES
// =====================================================

async function obtenerDisponibles(req, res) {

    try {

        const solicitudes =
            await solicitudesService.obtenerDisponibles(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            solicitudes

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// MIS SOLICITUDES
// =====================================================

async function obtenerMisSolicitudes(req, res) {

    try {

        const solicitudes =
            await solicitudesService.obtenerMisSolicitudes(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            solicitudes

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// MIS TRABAJOS
// =====================================================

async function obtenerMisTrabajos(req, res) {

    try {

        const solicitudes =
            await solicitudesService.obtenerMisTrabajos(
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            solicitudes

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// CONSULTAR SOLICITUD
// =====================================================

async function obtenerPorId(req, res) {

    try {

        const solicitud =
            await solicitudesService.obtenerPorId(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            solicitud

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// ACEPTAR SOLICITUD
// =====================================================

async function aceptarSolicitud(req, res) {

    try {

        const solicitud =
            await solicitudesService.aceptarSolicitud(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            solicitud

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// ENTREGAR RESEÑA
// =====================================================

async function entregarResena(req, res) {

    try {

        const resultado =
            await solicitudesService.entregarResena(
                req.params.id,
                req.usuario.id,
                req.body || {}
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
// COMPLETAR SOLICITUD
// =====================================================

async function completarSolicitud(req, res) {

    try {

        const solicitud =
            await solicitudesService.completarSolicitud(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            solicitud

        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// CANCELAR SOLICITUD
// =====================================================

async function cancelarSolicitud(req, res) {

    try {

        const resultado =
            await solicitudesService.cancelarSolicitud(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,

            ...resultado

        });

    } catch (error) {

        return responderError(res, error);

    }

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