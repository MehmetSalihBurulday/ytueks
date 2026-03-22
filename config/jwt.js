const fs = require('fs');
const path = require('path');

const privateKeyPath = path.resolve(process.env.JWT_PRIVATE_KEY_PATH || 'private.pem');
const publicKeyPath = path.resolve(process.env.JWT_PUBLIC_KEY_PATH || 'public.pem');

const JWT_PRIVATE_KEY = fs.readFileSync(privateKeyPath, 'utf8');
const JWT_PUBLIC_KEY = fs.readFileSync(publicKeyPath, 'utf8');

module.exports = { JWT_PRIVATE_KEY, JWT_PUBLIC_KEY };
