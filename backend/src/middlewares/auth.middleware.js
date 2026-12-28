const { auth } = require('../config/firebase');

async function verificarAutenticacion(req, res, next) {
    try {
        const autorizacion = req.headers.authorization;

        if (!autorizacion || !autorizacion.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                error: 'Se requiere autenticación.'
            });
        }

        const token = autorizacion.slice(7).trim();

        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'Token de autenticación no proporcionado.'
            });
        }

        const tokenDecodificado = await auth.verifyIdToken(token, true);

        req.usuario = {
            id: tokenDecodificado.uid,
            correo: tokenDecodificado.email || null
        };

        next();

    } catch (error) {
        console.error('Error de autenticación:', error.code);

        return res.status(401).json({
            success: false,
            error: 'La sesión no es válida o ha expirado.'
        });
    }
}

module.exports = verificarAutenticacion;