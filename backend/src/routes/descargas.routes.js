const express = require('express');

const descargasController =
    require('../controllers/descargas.controller');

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
// RUTAS
// =====================================================

router.get(
    '/mis-descargas',
    descargasController.obtenerMisDescargas
);

router.post(
    '/:obraId',
    descargasController.descargarObra
);

module.exports = router;