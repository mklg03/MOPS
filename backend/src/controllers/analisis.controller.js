const analisisService = require('../services/analisis.service');

async function analizarObra(req, res) {

    try {

        const obraId = req.body?.obraId;

        if (
            typeof obraId !== 'string' ||
            !/^[a-zA-Z0-9_-]{1,100}$/.test(obraId)
        ) {

            return res.status(400).json({

                success: false,
                error: 'El identificador de la obra es inválido.'

            });

        }

        const resultado = await analisisService.analizarObra(
            obraId,
            req.usuario.id
        );

        return res.status(200).json(resultado);

    } catch (error) {

        console.error(
            'Error al analizar la obra:',
            error
        );

        return res.status(error.status || 500).json({

            success: false,

            error: error.status
                ? error.message
                : 'Error interno durante el análisis.'

        });

    }

}

module.exports = {

    analizarObra

};