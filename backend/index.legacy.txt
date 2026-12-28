require('dotenv').config();
const express = require('express');
const admin = require('firebase-admin');
const { createClient } = require('@supabase/supabase-js');
const multer = require('multer'); // <-- NUEVO: Para manejar subida de archivos

const app = express();
app.use(express.json());

// =========================================================
// CONFIGURACIÓN DE MULTER (Manejo de archivos en memoria)
// =========================================================
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // Límite de 10 MB por archivo
});

// =========================================================
// 1. CONEXIÓN A FIREBASE Y SUPABASE
// =========================================================
const serviceAccount = require('./firebase-key.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: "mops-60c11.appspot.com"
});
const db = admin.firestore();
const bucket = admin.storage().bucket();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// =========================================================
// 2. RUTAS: GESTIÓN DE ARCHIVOS MULTIMEDIA (Firebase Storage)
// =========================================================
// =========================================================
// 2. RUTAS: GESTIÓN DE ARCHIVOS MULTIMEDIA Y REGISTRO EN FIRESTORE
// =========================================================

// Endpoint para subir la obra a Supabase y registrar sus metadatos en Firestore
app.post('/api/obras/subir', upload.single('archivo'), async (req, res) => {
  try {
    // 1. Validar que venga el archivo
    if (!req.file) {
      return res.status(400).json({ error: "No se envió ningún archivo." });
    }

    // 2. Capturar los datos adicionales enviados desde el formulario
    const { titulo, descripcion, usuarioId } = req.body;

    if (!usuarioId || !titulo) {
      return res.status(400).json({ error: "Faltan campos obligatorios: usuarioId y titulo." });
    }

    // 3. Subir el archivo físico a Supabase Storage
    const nombreArchivo = `${Date.now()}_${req.file.originalname.replace(/\s+/g, '_')}`;

    const { data, error: errorSupabase } = await supabase
      .storage
      .from('Artworks') 
      .upload(nombreArchivo, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false
      });

    if (errorSupabase) {
      throw new Error(`Error de Supabase: ${errorSupabase.message}`);
    }

    // 4. Obtener la URL pública de la imagen alojada en Supabase
    const { data: urlData } = supabase
      .storage
      .from('Artworks')
      .getPublicUrl(nombreArchivo);

    const urlPublica = urlData.publicUrl;

    // 5. Guardar el documento completo en la colección 'obras' de Firestore
    const nuevaObraRef = await db.collection('obras').add({
      titulo,
      descripcion: descripcion || "",
      usuarioId,
      urlMultimedia: urlPublica,
      fechaCreacion: admin.firestore.FieldValue.serverTimestamp(),
      meGustas: 0 // Lo inicializamos para futuros sistemas de interacción
    });

    // 6. Responder al cliente con el éxito de toda la operación
    res.status(201).json({
      success: true,
      message: "Obra subida a Supabase y registrada en Firestore con éxito 🚀",
      obraId: nuevaObraRef.id,
      urlImagen: urlPublica
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// =========================================================
// 3. RUTAS: SISTEMA DE USUARIOS Y TOKENS (Firestore)
// =========================================================

// Endpoint para registrar un usuario nuevo con su "billetera" en 0
app.post('/api/usuarios/crear', async (req, res) => {
  try {
    const { usuarioId, nombre, email } = req.body;

    await db.collection('usuarios').doc(usuarioId).set({
      nombre,
      email,
      tokens: 0, // Inicia con 0 tokens
      fechaCreacion: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(201).json({ success: true, message: "Usuario creado con billetera inicializada" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Endpoint para dar o quitar tokens (Recompensas / Gastos)
app.post('/api/tokens/actualizar', async (req, res) => {
  try {
    const { usuarioId, cantidad, motivo } = req.body; 
    // "cantidad" puede ser positiva (ganó tokens) o negativa (gastó tokens)

    const usuarioRef = db.collection('usuarios').doc(usuarioId);

    // Usamos FieldValue.increment para sumar o restar de forma segura
    await usuarioRef.update({
      tokens: admin.firestore.FieldValue.increment(cantidad)
    });

    // Guardamos un historial (trazabilidad) del movimiento
    await db.collection('historial_tokens').add({
      usuarioId,
      cantidad,
      motivo,
      fecha: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(200).json({ success: true, message: `Tokens actualizados correctamente (${cantidad})` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// =========================================================
// ENCENDER EL SERVIDOR
// =========================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`Endpoints listos: Obra Upload, User Create, Token Update`);
});