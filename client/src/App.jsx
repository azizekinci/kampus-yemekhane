import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CalendarDays, Search, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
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
  const [sayfalama, setSayfalama] = useState({ mevcutSayfa: 1, toplamSayfa: 1, toplamKayit: 0 });
  const [istatistikler, setIstatistikler] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [canliBildirim, setCanliBildirim] = useState('');

  // Arama, filtreleme ve sayfalama state'leri
  const [arama, setArama] = useState('');
  const [ogunFiltre, setOgunFiltre] = useState('');
  const [tarihFiltre, setTarihFiltre] = useState('');
  const [sayfa, setSayfa] = useState(1);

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
        api.get('/menuler', {
          params: {
            arama: arama.trim(),
            ogun: ogunFiltre,
            tarih: tarihFiltre,
            sayfa,
            limit: 6,
          },
        }),
        api.get('/istatistikler').catch(() => ({ data: null })),
      ]);

      const liste = Array.isArray(menuRes.data)
        ? menuRes.data
        : menuRes.data.veriler || menuRes.data.menuler || [];

      setMenuler(liste);
      if (menuRes.data?.sayfalama) {
        setSayfalama(menuRes.data.sayfalama);
      }
      setIstatistikler(istatistikRes.data);
    } catch (err) {
      console.error('Veriler alınırken hata:', err);
    } finally {
      setYukleniyor(false);
    }
  }, [arama, ogunFiltre, tarihFiltre, sayfa]);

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

  const filtreleriTemizle = () => {
    setArama('');
    setOgunFiltre('');
    setTarihFiltre('');
    setSayfa(1);
  };

  const yoneticiMi =
    kullanici?.role === 'admin' ||
    kullanici?.rol === 'admin' ||
    kullanici?.rol === 'yonetici';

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
        <div className="hero-banner">
          <div>
            <h1>Kampüs Yemekhane</h1>
            <p>Günlük menüleri incele, yemekleri puanla, görüşlerini paylaş.</p>
          </div>
          {!kullanici && (
            <button onClick={() => setAuthModalAcik(true)} className="btn btn-outline">
              Giriş Yap / Kayıt Ol
            </button>
          )}
        </div>

        {yoneticiMi && <AdminMenuForm onMenuEklendi={verileriGetir} />}

        <section className="menus-section">
          <div className="section-title">
            <CalendarDays size={22} />
            <h2>Güncel Yemekhane Menüleri</h2>
          </div>

          <div className="filter-bar">
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Yemek veya kategori ara..."
                value={arama}
                onChange={(e) => {
                  setArama(e.target.value);
                  setSayfa(1);
                }}
                style={{ width: '100%', paddingLeft: '2.2rem' }}
              />
            </div>

            <select
              value={ogunFiltre}
              onChange={(e) => {
                setOgunFiltre(e.target.value);
                setSayfa(1);
              }}
            >
              <option value="">Tüm Öğünler</option>
              <option value="sabah">Kahvaltı</option>
              <option value="ogle">Öğle Yemeği</option>
              <option value="aksam">Akşam Yemeği</option>
            </select>

            <div style={{ position: 'relative' }}>
  <input
    type="text"
    readOnly
    value={tarihFiltre ? tarihFiltre.split('-').reverse().join('.') : ''}
    placeholder="gg.aa.yyyy"
    onClick={() => document.getElementById('gizli-filtre-takvim').showPicker()}
    style={{ width: '100%', cursor: 'pointer', backgroundColor: '#fff' }}
  />
  <input
    id="gizli-filtre-takvim"
    type="date"
    value={tarihFiltre}
    min="2024-01-01"
    max="2030-12-31"
    onChange={(e) => {
      setTarihFiltre(e.target.value);
      setSayfa(1);
    }}
    style={{
      position: 'absolute',
      opacity: 0,
      pointerEvents: 'none',
      width: 0,
      height: 0,
    }}
  />
</div>

            <button type="button" onClick={filtreleriTemizle} className="btn btn-outline btn-sm">
              <RotateCcw size={14} />
              Temizle
            </button>
          </div>

          {yukleniyor ? (
            <p className="loading-text">Menüler yükleniyor...</p>
          ) : menuler.length === 0 ? (
            <div className="empty-state">
              Bu kriterlere uygun yayınlanmış bir menü bulunmuyor.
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

          {sayfalama.toplamSayfa > 1 && (
            <div className="pagination-bar">
              <button
                className="btn btn-outline btn-sm"
                disabled={sayfalama.mevcutSayfa <= 1}
                onClick={() => setSayfa((s) => Math.max(1, s - 1))}
              >
                <ChevronLeft size={16} />
                Önceki
              </button>
              <span className="pagination-info">
                Sayfa {sayfalama.mevcutSayfa} / {sayfalama.toplamSayfa}
              </span>
              <button
                className="btn btn-outline btn-sm"
                disabled={sayfalama.mevcutSayfa >= sayfalama.toplamSayfa}
                onClick={() => setSayfa((s) => Math.min(sayfalama.toplamSayfa, s + 1))}
              >
                Sonraki
                <ChevronRight size={16} />
              </button>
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