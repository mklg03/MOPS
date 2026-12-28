const express = require('express');
const cors = require('cors');

const usuariosRoutes = require('./routes/usuarios.routes');
const obrasRoutes = require('./routes/obras.routes');
const descargasRoutes =
    require('./routes/descargas.routes');
const creditosRoutes =
    require('./routes/creditos.routes');
const solicitudesRoutes =
    require('./routes/solicitudes.routes');
const resenasRoutes =
    require('./routes/resenas.routes');

const analisisRoutes =
    require('./routes/analisis.routes');

const app = express();

// =========================================================
// CONFIGURACIÓN GENERAL
// =========================================================

app.use(cors({
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));



app.use(express.json({ limit: '1mb' }));

// =========================================================
// ESTADO DEL SERVIDOR
// =========================================================

app.get('/', (req, res) => {
    res.status(200).json({
        servicio: 'MOPS - Backend principal',
        estado: 'activo',
        version: '1.0.0'
    });
});

// =========================================================
// RUTAS DE LA API
// =========================================================

app.use('/api/usuarios', usuariosRoutes);
app.use('/api/obras', obrasRoutes);
app.use('/api/descargas', descargasRoutes);
app.use('/api/creditos', creditosRoutes);
app.use('/api/solicitudes', solicitudesRoutes);
app.use('/api/resenas', resenasRoutes);
app.use('/api/analisis', analisisRoutes);


// =========================================================
// RUTAS NO ENCONTRADAS
// =========================================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'La ruta solicitada no existe.'
    });
});

// =========================================================
// MANEJO GLOBAL DE ERRORES
// =========================================================

app.use((error, req, res, next) => {
    console.error('Error del servidor:', error);

    if (res.headersSent) {
        return next(error);
    }

    const estado = error.status === 400
        ? 400
        : error.status === 413
            ? 413
            : 500;

    return res.status(estado).json({
        success: false,
        error: estado === 400
            ? 'La solicitud contiene datos inválidos.'
            : estado === 413
                ? 'La solicitud supera el tamaño permitido.'
                : 'Error interno del servidor.'
    });
});

module.exports = app;