require('dotenv').config();

const app = require('./src/app');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
    console.log('\n========================================');
    console.log(' MOPS - Backend principal');
    console.log('========================================');
    console.log(`Servidor: http://${HOST}:${PORT}`);
    console.log('Estado: Activo');
    console.log('Módulos disponibles: Usuarios, Obras y Descargas');
    console.log('========================================\n');
});