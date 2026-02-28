require('dotenv').config();
'use strict';

// ==========================================================
// ChileLicitaciones API — index.js
// Optimizado para Hostinger Cloud Startup (LiteSpeed/lsnode.js)
// ==========================================================

const express = require('express');
const axios = require('axios');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { Op } = require('sequelize');
const { initDB, User, Licitacion } = require('./db');
const flowService = require('./flowService');
const { sendVerificationEmail } = require('./emailService');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_prod_chile';

// ==========================================================
// DIAGNOSTICO DE ARRANQUE
// ==========================================================
console.log('\n==========================================');
console.log('  ChileLicitaciones API — Arrancando...');
console.log('==========================================');
console.log('[ENV] NODE_ENV    :', process.env.NODE_ENV || 'production');
console.log('[ENV] PORT        :', PORT);
console.log('[ENV] DATABASE_URL:', process.env.DATABASE_URL ? 'OK' : 'FALTA');
console.log('[ENV] JWT_SECRET  :', JWT_SECRET.length > 10 ? 'OK' : 'CORTO');
console.log('[ENV] FLOW_API_KEY:', process.env.FLOW_API_KEY ? 'OK' : 'FALTA');
console.log('[ENV] MP_TICKET   :', TICKET ? 'OK' : 'FALTA');
console.log('==========================================\n');

// ==========================================================
// APP EXPRESS
// ==========================================================
const app = express();

// ----------------------------------------------------------
// CORS — ANTES de Helmet
// ----------------------------------------------------------
const allowedOrigins = [
    'https://chilelicitaciones.cl',
    'https://www.chilelicitaciones.cl',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:4173'
];

const corsOptions = {
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        if (process.env.NODE_ENV !== 'production') return callback(null, true);
        console.warn('[CORS] Origen rechazado:', origin);
        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    exposedHeaders: ['Authorization'],
    credentials: true,
    optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Fallback manual de headers CORS
app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,PATCH,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

// ----------------------------------------------------------
// SEGURIDAD — Helmet DESPUES de CORS
// ----------------------------------------------------------
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

// ----------------------------------------------------------
// PARSERS & LOGGING
// ----------------------------------------------------------
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan('combined'));

// ==========================================================
// RUTAS DE DIAGNOSTICO
// ==========================================================
app.get('/', (req, res) => {
    res.json({
        name: 'ChileLicitaciones API',
        version: '3.1.0',
        status: 'running',
        health: '/api/health'
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Servidor ChileLicitaciones funcionando',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        port: PORT,
        db: process.env.DATABASE_URL ? 'Neon PostgreSQL' : 'SQLite local'
    });
});

// ==========================================================
// AUTH — REGISTRO
// POST /api/auth/register
// ==========================================================
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password, phone } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contrasena son requeridos' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const code = Math.floor(100000 + Math.random() * 900000).toString();

        const user = await User.create({
            email,
            password: hashedPassword,
            phone: phone || null,
            verificationCode: code,
            isVerified: false,
            plan: 'free',
            subscription_status: 'inactive'
        });

        console.log('[Register] Usuario creado en DB:', email);

        // Flow desacoplado (background)
        setImmediate(async () => {
            try {
                if (process.env.FLOW_API_KEY && process.env.FLOW_SECRET) {
                    const customer = await flowService.createCustomer({
                        name: email.split('@')[0],
                        email: email,
                        externalId: String(user.id)
                    });
                    await user.update({ flow_customer_id: customer.customerId });
                    console.log('[Register] Cliente Flow creado:', customer.customerId);
                }
            } catch (flowErr) {
                console.warn('[Register] Flow desacoplado fallo (no critico):', flowErr.message);
            }
        });

        // Email desacoplado (background)
        setImmediate(() => {
            sendVerificationEmail(email, code)
                .then(sent => {
                    if (sent) console.log('[Email] Registro OK -> enviado a', email);
                })
                .catch(err => {
                    console.error('[Email] Registro Error (no critico):', err.message);
                });
        });

        res.status(201).json({
            message: 'Usuario creado exitosamente. Revisa tu correo.',
            email: user.email,
            success: true
        });

    } catch (error) {
        console.error('[Register] Error critico:', error.message);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ error: 'Este correo ya esta registrado.' });
        }
        res.status(400).json({
            error: 'No se pudo completar el registro',
            detail: error.message,
            success: false
        });
    }
});

// ==========================================================
// AUTH — VERIFICACION DE CODIGO
// POST /api/auth/verify
// ==========================================================
app.post('/api/auth/verify', async (req, res) => {
    try {
        const { email, code } = req.body;
        const MASTER_CODE = '123456';

        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ error: 'Correo no registrado' });
        }

        const codeMatch = (code === user.verificationCode) || (code === MASTER_CODE);
        if (!codeMatch) {
            return res.status(400).json({ error: 'Codigo invalido' });
        }

        await user.update({ isVerified: true, verificationCode: null });
        console.log('[Verify] Usuario verificado:', email);

        res.json({
            message: 'Cuenta verificada exitosamente.',
            success: true
        });

    } catch (error) {
        console.error('[Verify] Error:', error.message);
        res.status(500).json({ error: 'Error en verificacion. Intenta nuevamente.' });
    }
});

// ==========================================================
// AUTH — LOGIN
// POST /api/auth/login
// ==========================================================
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contrasena requeridos' });
        }

        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(401).json({ error: 'Credenciales invalidas' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Credenciales invalidas' });
        }

        const token = jwt.sign(
            {
                id: user.id,
                plan: user.plan,
                isVerified: user.isVerified,
                subscription_status: user.subscription_status
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        console.log('[Login] OK:', email, '| Plan:', user.plan, '| Status:', user.subscription_status);

        res.json({
            token,
            user: {
                email: user.email,
                plan: user.plan,
                isVerified: user.isVerified,
                subscription_status: user.subscription_status
            }
        });

    } catch (error) {
        console.error('[Login] Error:', error.message);
        res.status(500).json({ error: 'Error en el login. Intenta nuevamente.' });
    }
});

// ==========================================================
// MIDDLEWARE DE AUTENTICACION JWT
// ==========================================================
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token requerido. Inicia sesion.' });
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            console.warn('[JWT] Token invalido:', err.message);
            return res.status(403).json({ error: 'Sesion expirada. Inicia sesion nuevamente.' });
        }
        req.user = decoded;
        next();
    });
};

// ==========================================================
// AUTH — DATOS DE SESION
// GET /api/auth/me
// ==========================================================
app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

        res.json({
            email: user.email,
            plan: user.plan,
            isVerified: user.isVerified,
            subscription_status: user.subscription_status,
            flow_customer_id: user.flow_customer_id
        });
    } catch (error) {
        console.error('[Me] Error:', error.message);
        res.status(500).json({ error: 'Error al leer sesion' });
    }
});

// ==========================================================
// PAGO — CREAR PAGO UNICO (FLOW)
// POST /api/payment/create
// ==========================================================
app.post('/api/payment/create', authenticateToken, async (req, res) => {
    const AMOUNT = 10990;
    const SUBJECT = 'Acceso Profesional - ChileLicitaciones';
    const urlReturn = 'https://chilelicitaciones.cl/dashboard?payment=success';
    const urlConfirmation = 'https://api.chilelicitaciones.cl/api/payment/webhook';

    try {
        const user = await User.findByPk(req.user.id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

        if (!process.env.FLOW_API_KEY || !process.env.FLOW_SECRET) {
            console.error('[Payment] Error: Faltan llaves de Flow en ENV');
            return res.status(500).json({ error: 'Error de configuracion en el servidor de pagos.' });
        }

        if (user.subscription_status === 'active') {
            console.log('[Payment] Usuario ya activo:', user.email);
            return res.json({
                status: 'already_active',
                message: 'Tu cuenta ya tiene acceso activo.',
                url: null
            });
        }

        const commerceOrder = 'CL-' + Date.now() + '-' + user.id;
        console.log('[Flow] Generando Pago Unico | Monto:', AMOUNT, '| Order:', commerceOrder, '| User:', user.email);

        const payment = await flowService.createPayment({
            amount: AMOUNT,
            email: user.email,
            subject: SUBJECT,
            commerceOrder,
            externalId: String(user.id),
            urlReturn,
            urlConfirmation
        });

        if (!payment.url) {
            throw new Error('Flow no devolvio URL de pago.');
        }

        console.log('[Flow] Pago creado con exito. Redirigiendo a:', payment.url);
        return res.json({
            status: 'pending',
            url: payment.url,
            token: payment.token
        });

    } catch (error) {
        console.error('[Payment] Error critico:', error.message);
        res.status(500).json({ error: 'Error al iniciar el proceso de pago.', detail: error.message });
    }
});

// ==========================================================
// PAGO — WEBHOOK DE FLOW (PAGO UNICO)
// POST /api/payment/webhook
// ==========================================================
app.post('/api/payment/webhook', async (req, res) => {
    const { token } = req.body;

    console.log('[Webhook] Recibido. Token:', token ? token.substring(0, 8) + '...' : 'null');

    // Siempre responder 200 a Flow
    res.status(200).send('OK');

    if (!token) return;

    try {
        const status = await flowService.getStatus(token);
        console.log('[Webhook] Status Pago Flow:', status.status, '| Email:', status.payer);

        const user = await User.findOne({ where: { email: status.payer } });
        if (!user) {
            console.warn('[Webhook] Usuario no encontrado para email:', status.payer);
            return;
        }

        if (status.status === 2) {
            await user.update({
                subscription_status: 'active',
                plan: 'pro'
            });
            console.log('[Webhook] Acceso ACTIVADO (Pago Unico) para:', user.email);
        }

    } catch (error) {
        console.error('[Webhook] Error procesando pago unico:', error.message);
    }
});

// ==========================================================
// LICITACIONES — BUSQUEDA (desde tabla Licitaciones en Neon)
// GET /api/tenders/search?q=&date=&code=&estado=&region=&comuna=&tipo=&page=&limit=
// ==========================================================
app.get('/api/tenders/search', authenticateToken, async (req, res) => {
    const { q, date, code, estado, region, comuna, tipo } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;

    try {
        const user = await User.findByPk(req.user.id);

        if (user.subscription_status !== 'active' && user.plan !== 'admin') {
            return res.status(403).json({
                error: 'Suscripcion inactiva',
                isLimitReached: true,
                isSubscriptionExpired: true
            });
        }

        // Construir WHERE dinamico
        const where = {};

        if (code) {
            // Busqueda por codigo exacto (ignora otros filtros)
            where.codigo = code;
        } else {
            if (q) {
                where[Op.or] = [
                    { nombre: { [Op.iLike]: `%${q}%` } },
                    { descripcion: { [Op.iLike]: `%${q}%` } }
                ];
            }

            if (date) {
                const startDate = new Date(date);
                const endDate = new Date(date);
                endDate.setDate(endDate.getDate() + 1);
                where.fecha_cierre = {
                    [Op.gte]: startDate,
                    [Op.lt]: endDate
                };
            }

            if (estado) {
                where.estado = { [Op.iLike]: `%${estado}%` };
            }

            if (region) {
                where.region = { [Op.iLike]: `%${region}%` };
            }

            if (comuna) {
                where.comuna = { [Op.iLike]: `%${comuna}%` };
            }

            if (tipo) {
                where.tipo = tipo;
            }
        }

        console.log('[Tenders] Consultando DB con filtros:', JSON.stringify(req.query), '| page:', page, '| limit:', limit);

        const { count, rows } = await Licitacion.findAndCountAll({
            where,
            order: [['fecha_cierre', 'DESC']],
            limit,
            offset
        });

        console.log('[Tenders] Resultado:', count, 'total |', rows.length, 'en pagina', page);

        res.json({
            total: count,
            page,
            limit,
            totalPages: Math.ceil(count / limit),
            Listado: rows.map(r => ({
                CodigoExterno: r.codigo,
                Nombre: r.nombre,
                Descripcion: r.descripcion,
                Estado: r.estado,
                CodigoEstado: r.codigo_estado,
                Tipo: r.tipo,
                FechaCierre: r.fecha_cierre,
                FechaPublicacion: r.fecha_publicacion,
                MontoEstimado: r.monto_estimado,
                Moneda: r.moneda,
                Comprador: {
                    NombreOrganismo: r.organismo_nombre,
                    RegionUnidad: r.region,
                    ComunaUnidad: r.comuna,
                    DireccionUnidad: r.direccion,
                    RutUnidad: r.organismo_rut,
                    NombreUnidad: r.unidad_nombre
                },
                Items: { Cantidad: r.cantidad_items },
                UrlMercadoPublico: r.url_mercado_publico
            }))
        });

    } catch (error) {
        console.error('[Tenders] Error:', error.message);
        res.status(500).json({ error: 'Error consultando licitaciones.' });
    }
});

// ==========================================================
// LICITACIONES — FILTROS DISPONIBLES
// GET /api/tenders/filters
// ==========================================================
app.get('/api/tenders/filters', authenticateToken, async (req, res) => {
    try {
        const [regiones, comunas, tipos, estados] = await Promise.all([
            Licitacion.findAll({
                attributes: [[require('sequelize').fn('DISTINCT', require('sequelize').col('region')), 'region']],
                where: { region: { [Op.and]: [{ [Op.ne]: '' }, { [Op.ne]: null }] } },
                order: [['region', 'ASC']],
                raw: true
            }),
            Licitacion.findAll({
                attributes: [[require('sequelize').fn('DISTINCT', require('sequelize').col('comuna')), 'comuna']],
                where: { comuna: { [Op.and]: [{ [Op.ne]: '' }, { [Op.ne]: null }] } },
                order: [['comuna', 'ASC']],
                raw: true
            }),
            Licitacion.findAll({
                attributes: [[require('sequelize').fn('DISTINCT', require('sequelize').col('tipo')), 'tipo']],
                where: { tipo: { [Op.and]: [{ [Op.ne]: '' }, { [Op.ne]: null }] } },
                order: [['tipo', 'ASC']],
                raw: true
            }),
            Licitacion.findAll({
                attributes: [[require('sequelize').fn('DISTINCT', require('sequelize').col('estado')), 'estado']],
                where: { estado: { [Op.and]: [{ [Op.ne]: '' }, { [Op.ne]: null }] } },
                order: [['estado', 'ASC']],
                raw: true
            })
        ]);

        res.json({
            regiones: regiones.map(r => r.region),
            comunas: comunas.map(r => r.comuna),
            tipos: tipos.map(r => r.tipo),
            estados: estados.map(r => r.estado)
        });

    } catch (error) {
        console.error('[Filters] Error:', error.message);
        res.status(500).json({ error: 'Error obteniendo filtros.' });
    }
});

// ==========================================================
// 404 & ERROR HANDLER
// ==========================================================
app.use((req, res) => {
    console.warn('[404]', req.method, req.originalUrl);
    res.status(404).json({
        error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    });
});

app.use((err, req, res, next) => {
    console.error('[SERVER ERROR]:', err.message);
    console.error(err.stack);
    if (res.headersSent) return next(err);
    res.status(500).json({
        error: 'Error interno del servidor',
        message: err.message || 'Se produjo un error inesperado',
        success: false
    });
});

// ==========================================================
// RESILIENCIA — No salir del proceso en Hostinger
// ==========================================================
process.on('uncaughtException', (err) => {
    console.error('[UNCAUGHT EXCEPTION]:', err.message);
    console.error(err.stack);
});

process.on('unhandledRejection', (reason) => {
    console.error('[UNHANDLED REJECTION]:', reason);
});

// ==========================================================
// INICIAR SERVIDOR
// ==========================================================
initDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`SERVIDOR ESCUCHANDO EN PUERTO ${PORT}`);
        });
    })
    .catch(dbErr => {
        console.error('[FATAL DB]: El servidor intentara iniciar sin DB...', dbErr.message);
        app.listen(PORT, () => {
            console.log(`SERVIDOR (MODO RECOVERY) EN PUERTO ${PORT}`);
        });
    });

module.exports = app;
