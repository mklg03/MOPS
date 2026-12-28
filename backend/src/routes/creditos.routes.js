const express = require('express');

const creditosController =
    require('../controllers/creditos.controller');

const verificarAutenticacion =
    require('../middlewares/auth.middleware');

const router = express.Router();

router.use(verificarAutenticacion);

router.use((req, res, next) => {

    res.set('Cache-Control', 'private, no-store');

    next();

});

router.get(
    '/resumen',
    creditosController.obtenerResumen
);

router.get(
    '/movimientos',
    creditosController.obtenerMovimientos
);

module.exports = router;