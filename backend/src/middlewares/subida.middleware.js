const multer = require('multer');

const TIPOS_PERMITIDOS = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

const subida = multer({

    storage: multer.memoryStorage(),

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
        fields: 5,
        fieldSize: 32 * 1024
    },

    fileFilter: (req, archivo, callback) => {

        if (!TIPOS_PERMITIDOS.includes(archivo.mimetype)) {

            return callback(
                new Error('Solo se permiten imágenes JPEG, PNG y WEBP.')
            );

        }

        callback(null, true);

    }

}).single('archivo');

function verificarContenido(archivo) {

    const buffer = archivo.buffer;

    if (archivo.mimetype === 'image/jpeg') {

        return buffer.length >= 3 &&
            buffer[0] === 0xFF &&
            buffer[1] === 0xD8 &&
            buffer[2] === 0xFF;

    }

    if (archivo.mimetype === 'image/png') {

        return buffer.length >= 8 &&
            buffer.subarray(0, 8).equals(
                Buffer.from([
                    0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
                ])
            );

    }

    if (archivo.mimetype === 'image/webp') {

        return buffer.length >= 12 &&
            buffer.toString('ascii', 0, 4) === 'RIFF' &&
            buffer.toString('ascii', 8, 12) === 'WEBP';

    }

    return false;

}

function subirArchivo(req, res, next) {

    subida(req, res, error => {

        if (error) {

            const limiteExcedido =
                error.code === 'LIMIT_FILE_SIZE';

            return res.status(limiteExcedido ? 413 : 400).json({
                success: false,
                error: limiteExcedido
                    ? 'La imagen no puede superar los 10 MB.'
                    : 'El archivo o los datos de subida no son válidos.'
            });

        }

        if (!req.file) {

            return res.status(400).json({
                success: false,
                error: 'Debes seleccionar una imagen.'
            });

        }

        if (!verificarContenido(req.file)) {

            return res.status(400).json({
                success: false,
                error: 'El contenido del archivo no corresponde a una imagen permitida.'
            });

        }

        next();

    });

}

module.exports = subirArchivo;