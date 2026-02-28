'use strict';

const crypto = require('crypto');
const axios = require('axios');

class FlowService {
    constructor() {
        this.apiKey = process.env.FLOW_API_KEY;
        this.secret = process.env.FLOW_SECRET;
        this.baseUrl = process.env.FLOW_URL;
    }

    getSignature(params) {
        const sortedKeys = Object.keys(params).sort();
        const toSign = sortedKeys
            .map(key => `${key}=${params[key]}`)
            .join('&');
        return crypto
            .createHmac('sha256', this.secret)
            .update(toSign)
            .digest('hex');
    }

    async createCustomer({ name, email, externalId }) {
        const params = {
            apiKey: this.apiKey,
            name,
            email,
            externalId
        };
        params.s = this.getSignature(params);

        try {
            const formData = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => formData.append(key, value));
            const response = await axios.post(`${this.baseUrl}/customer/create`, formData);
            return response.data;
        } catch (error) {
            console.error('Flow Customer Error:', error.response?.data || error.message);
            throw new Error('Error al crear cliente en Flow');
        }
    }

    async createPayment({ amount, email, subject, commerceOrder, externalId, urlReturn, urlConfirmation }) {
        const params = {
            apiKey: this.apiKey,
            amount: amount,
            commerceOrder: commerceOrder,
            currency: 'CLP',
            email: email,
            subject: subject,
            externalId: externalId,
            urlReturn: urlReturn,
            urlConfirmation: urlConfirmation,
            paymentMethod: 1
        };

        params.s = this.getSignature(params);

        try {
            const formData = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => formData.append(key, value));
            const response = await axios.post(`${this.baseUrl}/payment/create`, formData);
            return response.data;
        } catch (error) {
            console.error('Flow Payment Error:', error.response?.data || error.message);
            throw new Error('Error al crear pago en Flow');
        }
    }

    validateSignature(params, receivedSignature) {
        const signature = this.getSignature(params);
        return signature === receivedSignature;
    }

    async getStatus(token) {
        const params = {
            apiKey: this.apiKey,
            token
        };
        params.s = this.getSignature(params);

        try {
            const response = await axios.get(`${this.baseUrl}/payment/getStatus`, { params });
            return response.data;
        } catch (error) {
            throw new Error('Error al validar status de Flow');
        }
    }
}

module.exports = new FlowService();
