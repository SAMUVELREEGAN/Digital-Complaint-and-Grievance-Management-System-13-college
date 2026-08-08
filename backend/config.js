module.exports = {
  PORT: 8000,
  MONGODB_URI: 'mongodb://127.0.0.1:27017/cgms',
  JWT_SECRET: 'cgms_jwt_secret_key_college_project_2026',
  JWT_EXPIRES_IN: '7d',
  UPLOAD_DIR: 'uploads',
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  ALLOWED_FILE_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
};
