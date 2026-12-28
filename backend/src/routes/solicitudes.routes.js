const express = require('express');

const solicitudesController =
    require('../controllers/solicitudes.controller');

const verificarAutenticacion =
    require('../middlewares/auth.middleware');

const router = express.Router();

// =====================================================
// AUTENTICACIÓN
// =====================================================

router.use(verificarAutenticacion);

router.use((req, res, next) => {

    res.set('Cache-Control', 'private, no-store');

    next();

});

// =====================================================
// VALIDAR IDENTIFICADOR
// =====================================================

router.param('id', (req, res, next, id) => {

    if (
        typeof id !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(id)
    ) {

        return res.status(400).json({

            success: false,

            error: 'El identificador de solicitud no es válido.'

        });

    }

    next();

});

// =====================================================
// CREACIÓN
// =====================================================

router.post(
    '/',
    solicitudesController.crearSolicitud
);

// =====================================================
// CONSULTAS
// =====================================================

router.get(
    '/disponibles',
    solicitudesController.obtenerDisponibles
);

router.get(
    '/mis-solicitudes',
    solicitudesController.obtenerMisSolicitudes
);

router.get(
    '/mis-trabajos',
    solicitudesController.obtenerMisTrabajos
);

router.get(
    '/:id',
    solicitudesController.obtenerPorId
);

// =====================================================
// OPERACIONES
// =====================================================

router.post(
    '/:id/aceptar',
    solicitudesController.aceptarSolicitud
);

router.post(
    '/:id/entregar',
    solicitudesController.entregarResena
);

router.post(
    '/:id/completar',
    solicitudesController.completarSolicitud
);

router.post(
    '/:id/cancelar',
    solicitudesController.cancelarSolicitud
);

module.exports = router;