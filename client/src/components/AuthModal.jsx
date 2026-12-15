import React, { useState } from 'react';
import { X, Mail, Lock, User } from 'lucide-react';
import api from '../services/api';

const AuthModal = ({ acik, onKapat, onBasariliGiris }) => {
  const [kayitModu, setKayitModu] = useState(false);
  const [adSoyad, setAdSoyad] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  if (!acik) return null;

  const formuGonder = async (e) => {
    e.preventDefault();
    setHata('');
    setYukleniyor(true);

    try {
      const endpoint = kayitModu ? '/auth/kayit' : '/auth/giris';
      const payload = kayitModu
        ? { ad_soyad: adSoyad, email, sifre }
        : { email, sifre };

      const res = await api.post(endpoint, payload);

      if (res.data.token) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('kullanici', JSON.stringify(res.data.kullanici));
        onBasariliGiris(res.data.kullanici);
        onKapat();
      } else if (kayitModu) {
        setKayitModu(false);
        setHata('Kayıt başarılı! Şimdi giriş yapabilirsiniz.');
      }
    } catch (err) {
      setHata(
        err.response?.data?.hata ||
          err.response?.data?.mesaj ||
          'İşlem sırasında bir hata oluştu.'
      );
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-header">
          <h2>{kayitModu ? 'Hesap Oluştur' : 'Giriş Yap'}</h2>
          <button onClick={onKapat} className="btn-icon">
            <X size={20} />
          </button>
        </div>

        {hata && <div className="alert alert-error">{hata}</div>}

        <form onSubmit={formuGonder} className="auth-form">
          {kayitModu && (
            <div className="form-group">
              <label>Ad Soyad</label>
              <div className="input-with-icon">
                <User size={16} />
                <input
                  type="text"
                  required
                  placeholder="Örn: Ahmet Yılmaz"
                  value={adSoyad}
                  onChange={(e) => setAdSoyad(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label>E-posta</label>
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                type="email"
                required
                placeholder="ogrenci@universite.edu.tr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Şifre</label>
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={sifre}
                onChange={(e) => setSifre(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={yukleniyor} className="btn btn-primary btn-full">
            {yukleniyor
              ? 'İşleniyor...'
              : kayitModu
              ? 'Kayıt Ol'
              : 'Giriş Yap'}
          </button>
        </form>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setKayitModu(!kayitModu);
              setHata('');
            }}
          >
            {kayitModu
              ? 'Zaten hesabın var mı? Giriş Yap'
              : 'Hesabın yok mu? Kayıt Ol'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;