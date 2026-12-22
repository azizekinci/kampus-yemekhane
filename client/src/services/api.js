import axios from 'axios';

// Backend adresi; istenirse client/.env içinde VITE_API_URL ile değiştirilebilir
export const SUNUCU_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Oturum, sunucunun gönderdiği httpOnly session çerezi ile taşınır (withCredentials)
const api = axios.create({
  baseURL: `${SUNUCU_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API'den gelen hata mesajını tek bir yerden okumak için yardımcı
export const hataMesaji = (err, varsayilan = 'Bir hata oluştu.') =>
  err?.response?.data?.hata || err?.response?.data?.mesaj || varsayilan;

export default api;
