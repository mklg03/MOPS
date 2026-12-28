const express = require('express');

const verificarAutenticacion =
    require('../middlewares/auth.middleware');

const controller =
    require('../controllers/analisis.controller');

const router = express.Router();

router.use(verificarAutenticacion);

router.use((req, res, next) => {

    res.set('Cache-Control', 'private, no-store');

    next();

});

router.post(
    '/',
    controller.analizarObra
);

module.exports = router;