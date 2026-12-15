import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CalendarDays } from 'lucide-react';
import api from './services/api';
import socket from './services/socket';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import MenuCard from './components/MenuCard';
import AdminMenuForm from './components/AdminMenuForm';
import StatsPanel from './components/StatsPanel';
import './App.css';

function App() {
  const [kullanici, setKullanici] = useState(null);
  const [authModalAcik, setAuthModalAcik] = useState(false);
  const [menuler, setMenuler] = useState([]);
  const [istatistikler, setIstatistikler] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [canliBildirim, setCanliBildirim] = useState('');

  useEffect(() => {
    const kayitliKullanici = localStorage.getItem('kullanici');
    if (kayitliKullanici) {
      try {
        setKullanici(JSON.parse(kayitliKullanici));
      } catch {
        localStorage.removeItem('kullanici');
        localStorage.removeItem('token');
      }
    }
  }, []);

  const verileriGetir = useCallback(async () => {
    try {
      const [menuRes, istatistikRes] = await Promise.all([
        api.get('/menuler'),
        api.get('/istatistikler').catch(() => ({ data: null })),
      ]);

      setMenuler(Array.isArray(menuRes.data) ? menuRes.data : menuRes.data.menuler || []);
      setIstatistikler(istatistikRes.data);
    } catch (err) {
      console.error('Veriler alınırken hata:', err);
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    verileriGetir();
  }, [verileriGetir]);

  useEffect(() => {
    const bildirimDinle = (veri) => {
      setCanliBildirim(veri?.mesaj || 'Yeni yemekhane menüsü yayınlandı!');
      verileriGetir();
      setTimeout(() => setCanliBildirim(''), 6000);
    };

    socket.on('yeni_menu_bildirimi', bildirimDinle);
    return () => {
      socket.off('yeni_menu_bildirimi', bildirimDinle);
    };
  }, [verileriGetir]);

  const cikisYap = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('kullanici');
    setKullanici(null);
  };

  const menuSilindi = (silinenId) => {
    setMenuler((prev) => prev.filter((m) => m.id !== silinenId));
    verileriGetir();
  };

  return (
    <div className="app-wrapper">
      <Navbar
        kullanici={kullanici}
        onGirisAc={() => setAuthModalAcik(true)}
        onCikisYap={cikisYap}
      />

      {canliBildirim && (
        <div className="live-toast">
          <Bell size={18} />
          <span>{canliBildirim}</span>
        </div>
      )}

      <main className="main-container">
        {kullanici?.rol === 'admin' && (
          <AdminMenuForm onMenuEklendi={verileriGetir} />
        )}

        <section className="menus-section">
          <div className="section-title">
            <CalendarDays size={22} />
            <h2>Güncel Yemekhane Menüleri</h2>
          </div>

          {yukleniyor ? (
            <p className="loading-text">Menüler yükleniyor...</p>
          ) : menuler.length === 0 ? (
            <div className="empty-state">
              Henüz yayınlanmış bir menü bulunmuyor.
            </div>
          ) : (
            <div className="menus-grid">
              {menuler.map((menu) => (
                <MenuCard
                  key={menu.id}
                  menu={menu}
                  kullanici={kullanici}
                  onPuanVerildi={verileriGetir}
                  onMenuSil={menuSilindi}
                />
              ))}
            </div>
          )}
        </section>

        <StatsPanel istatistikler={istatistikler} />
      </main>

      <AuthModal
        acik={authModalAcik}
        onKapat={() => setAuthModalAcik(false)}
        onBasariliGiris={(yeniKullanici) => setKullanici(yeniKullanici)}
      />
    </div>
  );
}

export default App;