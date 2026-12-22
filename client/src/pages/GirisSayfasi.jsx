import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { hataMesaji } from '../services/api';

// Ekran 1: Giriş / Kayıt
const GirisSayfasi = () => {
  const { girisYap, kayitOl } = useAuth();
  const navigate = useNavigate();

  const [kayitModu, setKayitModu] = useState(false);
  const [adSoyad, setAdSoyad] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [mesaj, setMesaj] = useState({ tip: '', metin: '' });
  const [yukleniyor, setYukleniyor] = useState(false);

  const formuGonder = async (e) => {
    e.preventDefault();
    setMesaj({ tip: '', metin: '' });
    setYukleniyor(true);

    try {
      if (kayitModu) {
        await kayitOl(adSoyad, email, sifre);
        setKayitModu(false);
        setSifre('');
        setMesaj({ tip: 'basari', metin: 'Kayıt başarılı! Şimdi giriş yapabilirsiniz.' });
      } else {
        await girisYap(email, sifre);
        navigate('/');
      }
    } catch (err) {
      setMesaj({ tip: 'hata', metin: hataMesaji(err, 'İşlem sırasında bir hata oluştu.') });
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="modal-card">
        <div className="modal-header">
          <h1>{kayitModu ? 'Hesap Oluştur' : 'Giriş Yap'}</h1>
        </div>

        {mesaj.metin && (
          <div className={`alert ${mesaj.tip === 'hata' ? 'alert-error' : 'alert-success'}`}>
            {mesaj.metin}
          </div>
        )}

        <form onSubmit={formuGonder} className="auth-form">
          {kayitModu && (
            <div className="form-group">
              <label htmlFor="adSoyad">Ad Soyad</label>
              <div className="input-with-icon">
                <User size={16} />
                <input
                  id="adSoyad"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Örn: Ahmet Yılmaz"
                  value={adSoyad}
                  onChange={(e) => setAdSoyad(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">E-posta</label>
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                id="email"
                type="email"
                required
                placeholder="ogrenci@universite.edu.tr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="sifre">Şifre</label>
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                id="sifre"
                type="password"
                required
                minLength={kayitModu ? 6 : undefined}
                placeholder="••••••••"
                value={sifre}
                onChange={(e) => setSifre(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={yukleniyor} className="btn btn-primary btn-full">
            {yukleniyor ? 'İşleniyor...' : kayitModu ? 'Kayıt Ol' : 'Giriş Yap'}
          </button>
        </form>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setKayitModu(!kayitModu);
              setMesaj({ tip: '', metin: '' });
            }}
          >
            {kayitModu ? 'Zaten hesabın var mı? Giriş Yap' : 'Hesabın yok mu? Kayıt Ol'}
          </button>
        </div>
      </div>
    </section>
  );
};

export default GirisSayfasi;
