import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

// Oturum bilgisini tüm uygulamaya dağıtan sağlayıcı.
// Kullanıcı bilgisi localStorage yerine her açılışta sunucudan (/auth/me) doğrulanır.
export const AuthProvider = ({ children }) => {
  const [kullanici, setKullanici] = useState(null);
  const [oturumKontrolEdiliyor, setOturumKontrolEdiliyor] = useState(true);

  useEffect(() => {
    api
      .get('/auth/me')
      .then((res) => setKullanici(res.data.user))
      .catch(() => setKullanici(null))
      .finally(() => setOturumKontrolEdiliyor(false));
  }, []);

  const girisYap = async (email, sifre) => {
    const res = await api.post('/auth/login', { email, password: sifre });
    setKullanici(res.data.user);
    return res.data.user;
  };

  const kayitOl = (adSoyad, email, sifre) =>
    api.post('/auth/register', { full_name: adSoyad, email, password: sifre });

  const cikisYap = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setKullanici(null);
    }
  };

  const yoneticiMi = kullanici?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{ kullanici, yoneticiMi, oturumKontrolEdiliyor, girisYap, kayitOl, cikisYap }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => useContext(AuthContext);
