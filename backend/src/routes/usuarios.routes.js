const express = require('express');

const usuariosController = require('../controllers/usuarios.controller');

const verificarAutenticacion = require('../middlewares/auth.middleware');

const router = express.Router();

router.post(
    '/crear',
    verificarAutenticacion,
    usuariosController.crearPerfil
);

router.get(
    '/perfil',
    verificarAutenticacion,
    usuariosController.obtenerPerfil
);

module.exports = router;