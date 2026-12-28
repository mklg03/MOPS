const express = require('express');

const obrasController =
    require('../controllers/obras.controller');

const verificarAutenticacion =
    require('../middlewares/auth.middleware');

const subirArchivo =
    require('../middlewares/subida.middleware');

const router = express.Router();

router.use(verificarAutenticacion);

router.use((req, res, next) => {

    res.set('Cache-Control', 'private, no-store');

    next();

});

router.post(
    '/subir',
    subirArchivo,
    obrasController.publicarObra
);

router.get(
    '/publicas',
    obrasController.obtenerObrasPublicas
);

router.get(
    '/mis-obras',
    obrasController.obtenerMisObras
);

router.get(
    '/:id',
    obrasController.obtenerPorId
);

router.patch(
    '/:id/visibilidad',
    obrasController.cambiarVisibilidad
);

router.post(
    '/:id/visualizaciones',
    obrasController.registrarVisualizacion
);
module.exports = router;