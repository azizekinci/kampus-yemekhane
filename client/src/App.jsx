import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import socket from './services/socket';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import GirisSayfasi from './pages/GirisSayfasi';
import MenuListesi from './pages/MenuListesi';
import MenuDetay from './pages/MenuDetay';
import MenuFormSayfasi from './pages/MenuFormSayfasi';
import './App.css';

// Socket.io ile dinlenen tüm canlı olaylar
const CANLI_OLAYLAR = [
  'yeni_menu_bildirimi',
  'menu_guncellendi_bildirimi',
  'menu_silindi_bildirimi',
  'yeni_degerlendirme_bildirimi',
];

// Yalnızca yöneticinin girebileceği sayfaları korur
const YoneticiRotasi = ({ children }) => {
  const { yoneticiMi, oturumKontrolEdiliyor } = useAuth();
  if (oturumKontrolEdiliyor) return <p className="loading-text">Yükleniyor...</p>;
  return yoneticiMi ? children : <Navigate to="/giris" replace />;
};

function App() {
  const [canliBildirim, setCanliBildirim] = useState('');

  // Uygulamanın her sayfasında anlık bildirim göster
  useEffect(() => {
    let zamanlayici;
    const bildirimGoster = (veri) => {
      if (!veri?.mesaj) return;
      setCanliBildirim(veri.mesaj);
      clearTimeout(zamanlayici);
      zamanlayici = setTimeout(() => setCanliBildirim(''), 6000);
    };

    CANLI_OLAYLAR.forEach((olay) => socket.on(olay, bildirimGoster));
    return () => {
      clearTimeout(zamanlayici);
      CANLI_OLAYLAR.forEach((olay) => socket.off(olay, bildirimGoster));
    };
  }, []);

  return (
    <div className="app-wrapper">
      <Navbar />

      {canliBildirim && (
        <div className="live-toast" role="status" aria-live="polite">
          <Bell size={18} />
          <span>{canliBildirim}</span>
        </div>
      )}

      <main className="main-container">
        <Routes>
          <Route path="/" element={<MenuListesi />} />
          <Route path="/giris" element={<GirisSayfasi />} />
          <Route path="/menu/:id" element={<MenuDetay />} />
          <Route
            path="/yonetim/menu/yeni"
            element={
              <YoneticiRotasi>
                <MenuFormSayfasi />
              </YoneticiRotasi>
            }
          />
          <Route
            path="/yonetim/menu/:id/duzenle"
            element={
              <YoneticiRotasi>
                <MenuFormSayfasi />
              </YoneticiRotasi>
            }
          />
          <Route path="*" element={<div className="empty-state">Sayfa bulunamadı.</div>} />
        </Routes>
      </main>

      <footer className="site-footer">
        Kampüs Yemekhane · BMB315 Web Programlama
      </footer>
    </div>
  );
}

export default App;
