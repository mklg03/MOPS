const express = require('express');

const resenasController =
    require('../controllers/resenas.controller');

const verificarAutenticacion =
    require('../middlewares/auth.middleware');

const router = express.Router();

router.use(verificarAutenticacion);

router.use((req, res, next) => {

    res.set('Cache-Control', 'private, no-store');

    next();

});

router.param('id', (req, res, next, id) => {

    if (
        typeof id !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(id)
    ) {

        return res.status(400).json({

            success: false,

            error: 'El identificador no es válido.'

        });

    }

    next();

});

router.get(
    '/recibidas',
    resenasController.obtenerRecibidas
);

router.get(
    '/elaboradas',
    resenasController.obtenerElaboradas
);

router.get(
    '/obra/:id',
    resenasController.obtenerPorObra
);

router.get(
    '/solicitud/:id',
    resenasController.obtenerPorSolicitud
);

module.exports = router;