# CLAUDE.md — ChileLicitaciones.cl

## Proyecto
SaaS de búsqueda de licitaciones públicas de Chile (Mercado Público).
Modelo freemium: registro gratis → suscripción paga para acceso completo.

## Arquitectura

```
[Frontend]                    [Backend]                      [Base de datos]
chilelicitaciones.cl    →    api.chilelicitaciones.cl    →    Neon PostgreSQL
React + Vite                 Node.js/Express                  Tablas: Users, Licitaciones
Hostinger public_html        Hostinger Node.js Apps           neondb (sa-east-1)

[n8n Cloud]
Sync diario Mercado Público → Neon (3x al día)

[Flow.cl]
Pasarela de pago (sandbox: sandbox.flow.cl)
```

## Stack Tecnológico
- **Frontend**: React 18 + Vite + React Router DOM v6
- **Backend**: Node.js 20 + Express + Sequelize + dotenv
- **DB**: Neon PostgreSQL (serverless)
- **Pagos**: Flow.cl (HMAC-SHA256, pago único)
- **Email**: Nodemailer + Hostinger SMTP (smtp.hostinger.com:465)
- **Sync**: n8n Cloud → API Mercado Público → Neon
- **Hosting**: Hostinger Cloud Startup (LiteSpeed/lsnode.js)

## Rutas del Backend
```
POST /api/auth/register     → Crear cuenta (email, password, phone)
POST /api/auth/verify       → Verificar código email (email, code)
POST /api/auth/login        → Login, retorna JWT + user
GET  /api/auth/me           → Datos del usuario autenticado
POST /api/payment/create    → Crear pago en Flow.cl, retorna URL
POST /api/payment/webhook   → Webhook de Flow (SIN JWT)
GET  /api/tenders/search    → Buscar licitaciones en Neon
GET  /api/tenders/filters   → Opciones de filtros (regiones, comunas, tipos, estados)
GET  /api/health            → Estado del servidor
```

## Modelo de Datos

### Tabla Users
| Campo | Tipo | Descripción |
|-------|------|-------------|
| email | VARCHAR(255) UNIQUE | Email del usuario |
| password | VARCHAR(255) | Hash bcrypt |
| phone | VARCHAR(50) | Opcional |
| plan | VARCHAR(20) | free / pro / admin |
| isVerified | BOOLEAN | Verificado por email |
| verificationCode | VARCHAR(10) | Código 6 dígitos |
| subscription_status | VARCHAR(20) | inactive / active / pending |
| flow_customer_id | VARCHAR(100) | ID cliente en Flow |
| requestCount | INTEGER | Contador de búsquedas |

### Tabla Licitaciones
| Campo | Tipo | Descripción |
|-------|------|-------------|
| codigo | VARCHAR(50) UNIQUE | Código Mercado Público |
| nombre | VARCHAR(500) | Nombre de la licitación |
| descripcion | TEXT | Descripción completa |
| estado | VARCHAR(100) | Publicada, Cerrada, Adjudicada, etc. |
| tipo | VARCHAR(10) | L1, LE, LP, LQ, LR, E2, CO, etc. |
| region | VARCHAR(200) | Región del organismo |
| comuna | VARCHAR(200) | Comuna del organismo |
| organismo_nombre | VARCHAR(500) | Nombre del organismo |
| monto_estimado | NUMERIC(15,2) | Monto estimado |
| moneda | VARCHAR(10) | CLP, USD, CLF, UTM, EUR |
| fecha_cierre | TIMESTAMP | Fecha de cierre |
| fecha_publicacion | TIMESTAMP | Fecha de publicación |
| datos_completos | JSONB | JSON completo de Mercado Público |

## Lógica de Acceso
- **Registro**: crea cuenta → envía código por email → verificación
- **Búsqueda**: solo si `subscription_status === 'active'` O `plan === 'admin'`
- **Pago**: Flow.cl pago único $10.990 CLP → webhook actualiza a pro/active
- **Código maestro verificación**: 123456 (para pruebas)

## Reglas de Hostinger (CRÍTICAS)
1. **app.listen SIN '0.0.0.0'** → LiteSpeed no arranca si se especifica
2. **dotenv obligatorio** → Las variables del panel NO se inyectan confiablemente
3. **.env se sobreescribe en cada deploy** → SIEMPRE recrear con valores reales
4. **.htaccess de Passenger en public_html** → OBLIGATORIO para que funcione CORS
5. **module.exports = app** → Al final de index.js
6. **Reiniciar**: `touch ~/domains/api.chilelicitaciones.cl/nodejs/tmp/restart.txt`
7. **Logs**: `cat ~/domains/api.chilelicitaciones.cl/nodejs/stderr.log`

## SSH
```
Host: 62.72.61.28
Puerto: 65002
Usuario: u913043985
```

## Rutas en el servidor
```
Backend: ~/domains/api.chilelicitaciones.cl/nodejs/
Frontend: ~/domains/chilelicitaciones.cl/public_html/
API .htaccess: ~/domains/api.chilelicitaciones.cl/public_html/.htaccess
API .env: ~/domains/api.chilelicitaciones.cl/nodejs/.env
API logs: ~/domains/api.chilelicitaciones.cl/nodejs/stderr.log
```

## Proceso de Deploy

### Backend
1. Generar ZIP (archivos en raíz, sin subcarpeta)
2. Subir a Node.js Apps en panel Hostinger
3. Desplegar
4. SSH → verificar .env tiene valores reales
5. SSH → verificar .htaccess Passenger en public_html
6. Probar https://api.chilelicitaciones.cl/api/health
7. Si 503 → ver stderr.log → limpiar → restart

### Frontend
1. `npm install && npm run build` (en local)
2. Subir contenido de dist/ a public_html de chilelicitaciones.cl
3. Verificar .htaccess de SPA routing está presente
4. Probar en ventana de incógnito (caché agresivo)

## Variables de Entorno (.env)
```
NODE_ENV=production
DATABASE_URL=postgresql://...neon...
JWT_SECRET=...
MP_TICKET=97B25810-1267-45AE-8C57-E2F3740899C8
FLOW_API_KEY=...
FLOW_SECRET=...
FLOW_URL=https://sandbox.flow.cl/api
APP_URL=https://api.chilelicitaciones.cl
EMAIL_HOST=smtp.hostinger.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=srv1076303.hstgr.cloud@chilelicitaciones.cl
EMAIL_PASS=...
```

## n8n Workflow
- Nombre: "ChileLicitaciones - Sync Mercado Publico"
- Schedule: 3x al día (7am, 1pm, 7pm Chile)
- Flujo: Lista del día → Extraer códigos → Lotes de 5 → Detalle por código (Execute Once for Each Item) → Mapear campos → Upsert en Neon
- Credencial Postgres: "Postgres account 6"
- Ticket MP: 97B25810-1267-45AE-8C57-E2F3740899C8

## API Mercado Público
- URL: https://api.mercadopublico.cl/servicios/v1/publico/licitaciones.json
- Parámetros: ticket (obligatorio), codigo, q, fecha (ddmmyyyy), estado
- Listado devuelve datos básicos; detalle por código devuelve datos completos
- Tipos: L1, LE, LP, LQ, LR (públicas), E2, CO, B2, H2, I2 (privadas), LS (servicios)
- Estados: publicada, cerrada, adjudicada, desierta, revocada, suspendida

## Pendientes
- [ ] Compilar y subir frontend con filtros avanzados
- [ ] Activar "Execute Once for Each Item" en nodo 5 de n8n
- [ ] Activar Schedule Trigger de n8n
- [ ] Configurar credenciales Flow sandbox correctas
- [ ] Arreglar email SMTP (error EAUTH)
- [ ] Agregar filtro por rango de monto
- [ ] Cargar datos históricos de licitaciones
