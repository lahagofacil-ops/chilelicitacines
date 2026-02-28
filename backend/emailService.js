require('dotenv').config();
'use strict';

const nodemailer = require('nodemailer');

const createTransporter = () => {
    const config = {
        host: process.env.EMAIL_HOST || 'smtp.hostinger.com',
        port: parseInt(process.env.EMAIL_PORT || '465', 10),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        tls: {
            rejectUnauthorized: false
        }
    };

    console.log('[Email] Transporter config — host:', config.host, '| port:', config.port, '| secure:', config.secure, '| user:', config.auth.user || '(no definido)');

    return nodemailer.createTransport(config);
};

const sendVerificationEmail = async (to, code) => {
    console.log('[Email] Iniciando envio a:', to);

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn('[Email] EMAIL_USER o EMAIL_PASS no configurados. Saltando envio.');
        return false;
    }

    const transporter = createTransporter();

    const mailOptions = {
        from: `"ChileLicitaciones" <${process.env.EMAIL_USER}>`,
        to: to,
        subject: 'Tu Codigo de Verificacion - ChileLicitaciones',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; padding: 30px; border-radius: 12px;">
                <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid #1e3a5f;">
                    <h2 style="color: #3b82f6; margin: 0; font-size: 26px; letter-spacing: 2px;">CHILELICITACIONES</h2>
                    <p style="color: #64748b; font-size: 13px; margin: 6px 0 0 0;">Inteligencia para Mercado Publico</p>
                </div>
                <div style="padding: 30px 0;">
                    <h3 style="color: #f1f5f9; text-align: center; margin-top: 0;">Verifica tu cuenta</h3>
                    <p style="color: #94a3b8; line-height: 1.7; text-align: center;">
                        Hola, bienvenido.<br>
                        Usa el siguiente codigo para validar tu identidad:
                    </p>
                    <div style="
                        background-color: #1e3a5f;
                        border: 2px dashed #3b82f6;
                        color: #60a5fa;
                        font-size: 38px;
                        font-weight: bold;
                        text-align: center;
                        padding: 22px;
                        margin: 28px auto;
                        letter-spacing: 10px;
                        border-radius: 10px;
                        max-width: 280px;
                    ">
                        ${code}
                    </div>
                    <p style="color: #64748b; font-size: 12px; text-align: center;">
                        Este codigo expira en 15 minutos.<br>
                        Si no solicitaste esto, ignora este correo.
                    </p>
                </div>
                <div style="text-align: center; border-top: 1px solid #1e3a5f; padding-top: 20px; color: #475569; font-size: 11px;">
                    &copy; ${new Date().getFullYear()} ChileLicitaciones. Todos los derechos reservados.<br>
                    <a href="https://chilelicitaciones.cl" style="color: #3b82f6; text-decoration: none;">chilelicitaciones.cl</a>
                </div>
            </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('[Email] Enviado exitosamente. MessageId:', info.messageId);
        return true;
    } catch (error) {
        console.error('[Email] ERROR al enviar (no critico):', error.code || error.message);
        return false;
    }
};

module.exports = { sendVerificationEmail };
