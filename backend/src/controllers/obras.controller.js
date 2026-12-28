const obrasService = require('../services/obras.service');

const CATEGORIAS = [
    'Fotografía',
    'Ilustración',
    'Arte digital',
    'Pintura',
    'Dibujo',
    'Diseño gráfico',
    'Modelado 3D',
    'Otro'
];

function responderError(res, error) {

    console.error('Error en módulo de obras:', error);

    return res.status(error.status || 500).json({
        success: false,
        error: error.status
            ? error.message
            : 'No se pudo completar la operación.'
    });

}

// =====================================================
// PUBLICAR OBRA
// =====================================================

async function publicarObra(req, res) {

    try {

        const {
            titulo,
            descripcion,
            categoria,
            etiquetas = '',
            visibilidad = 'privada'
        } = req.body ?? {};

        if (
            typeof titulo !== 'string' ||
            titulo.trim().length < 3 ||
            titulo.trim().length > 150
        ) {

            return res.status(400).json({
                success: false,
                error: 'El título debe contener entre 3 y 150 caracteres.'
            });

        }

        if (
            typeof descripcion !== 'string' ||
            descripcion.trim().length < 10 ||
            descripcion.trim().length > 5000
        ) {

            return res.status(400).json({
                success: false,
                error: 'La descripción debe contener entre 10 y 5000 caracteres.'
            });

        }

        if (!CATEGORIAS.includes(categoria)) {

            return res.status(400).json({
                success: false,
                error: 'La categoría seleccionada no es válida.'
            });

        }

        if (!['privada', 'publica'].includes(visibilidad)) {

            return res.status(400).json({
                success: false,
                error: 'La visibilidad no es válida.'
            });

        }

        if (typeof etiquetas !== 'string') {

            return res.status(400).json({
                success: false,
                error: 'Las etiquetas no son válidas.'
            });

        }

        const etiquetasProcesadas = [

            ...new Set(
                etiquetas
                    .split(',')
                    .map(etiqueta => etiqueta.trim())
                    .filter(Boolean)
            )

        ];

        if (
            etiquetasProcesadas.length > 15 ||
            etiquetasProcesadas.some(
                etiqueta => etiqueta.length > 50
            )
        ) {

            return res.status(400).json({
                success: false,
                error: 'Se permiten hasta 15 etiquetas de 50 caracteres cada una.'
            });

        }

        const datos = {

            titulo: titulo.trim(),
            descripcion: descripcion.trim(),
            categoria,
            etiquetas: etiquetasProcesadas,
            visibilidad

        };

        const obra = await obrasService.publicarObra(
            req.usuario.id,
            datos,
            req.file
        );

        return res.status(201).json({
            success: true,
            obra
        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// OBRAS PÚBLICAS
// =====================================================

async function obtenerObrasPublicas(req, res) {

    try {

        const obras =
            await obrasService.obtenerObrasPublicas();

        return res.status(200).json({
            success: true,
            obras
        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// MIS OBRAS
// =====================================================

async function obtenerMisObras(req, res) {

    try {

        const obras =
            await obrasService.obtenerMisObras(
                req.usuario.id
            );

        return res.status(200).json({
            success: true,
            obras
        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// DETALLE DE OBRA
// =====================================================

async function obtenerPorId(req, res) {

    try {

        const obra = await obrasService.obtenerPorId(
            req.params.id,
            req.usuario.id
        );

        return res.status(200).json({
            success: true,
            obra
        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// CAMBIAR VISIBILIDAD
// =====================================================

async function cambiarVisibilidad(req, res) {

    try {

        const { visibilidad } = req.body ?? {};

        const obra =
            await obrasService.cambiarVisibilidad(
                req.params.id,
                req.usuario.id,
                visibilidad
            );

        return res.status(200).json({
            success: true,
            obra
        });

    } catch (error) {

        return responderError(res, error);

    }

}

// =====================================================
// REGISTRAR VISUALIZACIÓN
// =====================================================

async function registrarVisualizacion(req, res) {

    try {

        const visualizaciones =
            await obrasService.registrarVisualizacion(
                req.params.id,
                req.usuario.id
            );

        return res.status(200).json({

            success: true,
            visualizaciones

        });

    } catch (error) {

        return responderError(res, error);

    }

}
module.exports = {

    publicarObra,
    obtenerObrasPublicas,
    obtenerMisObras,
    obtenerPorId,
    cambiarVisibilidad,
    registrarVisualizacion

};