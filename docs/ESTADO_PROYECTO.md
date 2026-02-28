# ChileLicitaciones.cl — Estado del Proyecto
## Fecha: 28 de febrero 2026

---

## ✅ FUNCIONANDO

### Backend (api.chilelicitaciones.cl)
- Node.js/Express en Hostinger Cloud Startup (LiteSpeed/lsnode.js)
- dotenv + archivo .env con credenciales reales en /nodejs/.env
- .htaccess de Passenger en public_html (necesario para CORS)
- app.listen(PORT, () => {}) SIN '0.0.0.0' (obligatorio para LiteSpeed)
- Rutas:
  - POST /api/auth/register
  - POST /api/auth/verify
  - POST /api/auth/login
  - GET /api/auth/me
  - POST /api/payment/create (Flow.cl sandbox)
  - POST /api/payment/webhook
  - GET /api/tenders/search (consulta Neon, filtros: q, date, code, estado, region, comuna, tipo, page, limit)
  - GET /api/tenders/filters (retorna opciones dinámicas de dropdowns)
  - GET /api/health

### Frontend (chilelicitaciones.cl)
- React + Vite, build en dist/ subido a public_html
- Páginas: Landing, Register, Login, Dashboard, Plans
- Dashboard con 7 filtros + paginación server-side
- .htaccess para SPA routing

### Base de datos (Neon PostgreSQL)
- Tabla Users: email, password, phone, plan, isVerified, subscription_status, etc.
- Tabla Licitaciones: 24 campos (codigo, nombre, descripcion, estado, tipo, region, comuna, organismo, monto, etc.)
- Índices para búsqueda rápida

### n8n (n8n Cloud)
- Flujo: Mercado Público → detalle por código → upsert en Neon
- Schedule: 3x al día (7am, 1pm, 7pm)
- Credencial Postgres: "Postgres account 6" (CEaxzAqyh8OQzrFq)

---

## ❌ PENDIENTE

### Frontend
- Compilar y subir última versión con filtros (getFilters, paginación)
- Agregar campo "valor/monto" a los filtros
- Mejorar diseño de TenderCards

### Backend
- Agregar filtro por rango de monto estimado
- Flow.cl: configurar credenciales sandbox correctas
- Email SMTP: error EAUTH (credenciales incorrectas)

### n8n
- Activar "Execute Once for Each Item" en nodo 5 (Detalle por Codigo)
- Verificar que guarde las 275+ licitaciones completas por día
- Activar el Schedule Trigger (está deshabilitado)

### General
- Probar flujo completo de pago con Flow sandbox
- Arreglar email de verificación
- Cargar datos históricos de licitaciones

---

## 🔧 CONFIGURACIÓN CRÍTICA

### Variables de entorno (.env en /nodejs/)
```
NODE_ENV=production
DATABASE_URL=postgresql://neondb_owner:npg_hjd38tiXHvNb@ep-weathered-flower-ac32sqqy-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require
JWT_SECRET=super_secret_for_chilelicitaciones_saas_2024_prod
MP_TICKET=97B25810-1267-45AE-8C57-E2F3740899C8
FLOW_API_KEY=39AF0CBF-1BCF-4DB9-B147-6311A8L780D4
FLOW_SECRET=8732017ac3ce6d5fe92cba31ea7ca64d361a6bfb
FLOW_URL=https://sandbox.flow.cl/api
APP_URL=https://api.chilelicitaciones.cl
EMAIL_HOST=smtp.hostinger.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=srv1076303.hstgr.cloud@chilelicitaciones.cl
EMAIL_PASS=zGDRF9aXP8n#s@#
```

### Reglas de Hostinger
- SIEMPRE recrear .env después de cada redeploy (Hostinger lo sobreescribe con placeholders)
- SIEMPRE mantener .htaccess de Passenger en public_html del API
- NUNCA usar '0.0.0.0' en app.listen
- Para reiniciar: touch ~/domains/api.chilelicitaciones.cl/nodejs/tmp/restart.txt
- Para ver errores: cat ~/domains/api.chilelicitaciones.cl/nodejs/stderr.log

### SSH
- Host: 62.72.61.28
- Puerto: 65002
- Usuario: u913043985

### Archivos del proyecto
- Backend ZIP: C:\Users\rfuen\Desktop\claude_code\backend_hostinger_v8.zip
- Frontend ZIP: C:\Users\rfuen\Desktop\claude_code\frontend_cl_v2.zip
- Frontend compilado: C:\Users\rfuen\Desktop\claude_code\dist\

### Usuario de prueba
- Email: lahagofacil@gmail.com
- Plan: pro (activado manualmente en Neon)
- Código maestro verificación: 123456
