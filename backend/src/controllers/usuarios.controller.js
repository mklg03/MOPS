const usuariosService = require('../services/usuarios.service');

async function crearPerfil(req, res) {
    try {
        const { id, correo } = req.usuario;
        const { nombre } = req.body ?? {};

        if (
            typeof nombre !== 'string' ||
            nombre.trim().length < 3 ||
            nombre.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                error: 'El nombre debe contener entre 3 y 100 caracteres.'
            });
        }

        if (!correo) {
            return res.status(400).json({
                success: false,
                error: 'El usuario no tiene un correo electrónico asociado.'
            });
        }

        const usuario = await usuariosService.crearPerfil(
            id,
            nombre,
            correo
        );

        return res.status(200).json({
            success: true,
            usuario
        });

    } catch (error) {
        console.error('Error al crear el perfil:', error);

        return res.status(500).json({
            success: false,
            error: 'No se pudo crear el perfil del usuario.'
        });
    }
}

async function obtenerPerfil(req, res) {
    try {
        const usuarioId = req.usuario.id;

        const usuario = await usuariosService.obtenerPerfil(usuarioId);

        if (!usuario) {
            return res.status(404).json({
                success: false,
                error: 'El perfil del usuario no existe.'
            });
        }

        return res.status(200).json({
            success: true,
            usuario
        });

    } catch (error) {
        console.error('Error al obtener el perfil:', error);

        return res.status(500).json({
            success: false,
            error: 'No se pudo obtener el perfil del usuario.'
        });
    }
}

module.exports = {
    crearPerfil,
    obtenerPerfil
};