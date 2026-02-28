require('dotenv').config();
'use strict';

const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');

const connectionString = process.env.DATABASE_URL || '';

let sequelize;

if (connectionString) {
    console.log('[DB] Conectando a Neon PostgreSQL...');
    sequelize = new Sequelize(connectionString, {
        dialect: 'postgres',
        protocol: 'postgres',
        dialectOptions: {
            ssl: {
                require: true,
                rejectUnauthorized: false
            }
        },
        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000
        },
        logging: false
    });
} else {
    console.warn('[DB] DATABASE_URL no definida. Usando SQLite local (solo para desarrollo).');
    sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, 'database.sqlite'),
        logging: false
    });
}

// ==========================================================
// MODELO DE USUARIO
// ==========================================================
const User = sequelize.define('User', {
    email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: true
    },
    plan: {
        type: DataTypes.STRING,
        defaultValue: 'free'
    },
    isVerified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    verificationCode: {
        type: DataTypes.STRING,
        allowNull: true
    },
    lastRequestDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    requestCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    flow_customer_id: {
        type: DataTypes.STRING,
        allowNull: true
    },
    flow_subscription_id: {
        type: DataTypes.STRING,
        allowNull: true
    },
    subscription_status: {
        type: DataTypes.STRING,
        defaultValue: 'inactive'
    }
}, {
    tableName: 'Users',
    timestamps: true
});

// ==========================================================
// MODELO DE LICITACION
// (Tabla creada por SQL y llenada por n8n — NO hacer sync/alter)
// ==========================================================
const Licitacion = sequelize.define('Licitacion', {
    codigo: { type: DataTypes.STRING(50), unique: true, allowNull: false },
    nombre: { type: DataTypes.STRING(500) },
    descripcion: { type: DataTypes.TEXT },
    estado: { type: DataTypes.STRING(100) },
    codigo_estado: { type: DataTypes.INTEGER },
    tipo: { type: DataTypes.STRING(10) },
    fecha_publicacion: { type: DataTypes.DATE },
    fecha_cierre: { type: DataTypes.DATE },
    fecha_adjudicacion: { type: DataTypes.DATE },
    monto_estimado: { type: DataTypes.DECIMAL(15, 2) },
    moneda: { type: DataTypes.STRING(10), defaultValue: 'CLP' },
    organismo_codigo: { type: DataTypes.STRING(100) },
    organismo_nombre: { type: DataTypes.STRING(500) },
    organismo_rut: { type: DataTypes.STRING(50) },
    unidad_nombre: { type: DataTypes.STRING(500) },
    region: { type: DataTypes.STRING(200) },
    comuna: { type: DataTypes.STRING(200) },
    direccion: { type: DataTypes.STRING(500) },
    tipo_convocatoria: { type: DataTypes.INTEGER },
    etapas: { type: DataTypes.INTEGER },
    cantidad_items: { type: DataTypes.INTEGER },
    url_mercado_publico: { type: DataTypes.STRING(500) },
    datos_completos: { type: DataTypes.JSONB },
    fecha_sync: { type: DataTypes.DATE }
}, {
    tableName: 'Licitaciones',
    timestamps: true
});

// ==========================================================
// INICIALIZAR DB
// ==========================================================
const initDB = async () => {
    try {
        await sequelize.authenticate();
        console.log('[DB] Conexion autenticada correctamente.');
        // Solo sync de User (alter). Licitaciones se maneja por SQL/n8n.
        await User.sync({ alter: true });
        console.log('[DB] Tabla Users sincronizada.');
    } catch (error) {
        console.error('[DB] Error de conexion:', error.message);
        throw error;
    }
};

module.exports = { User, Licitacion, initDB, sequelize };
