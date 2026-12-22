import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Search, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import api from '../services/api';
import socket from '../services/socket';
import { useAuth } from '../context/AuthContext';
import MenuCard from '../components/MenuCard';
import StatsPanel from '../components/StatsPanel';

// Ekran 2: Menü listesi (arama, filtreleme, sayfalama) + istatistikler
const MenuListesi = () => {
  const { kullanici } = useAuth();
  const [menuler, setMenuler] = useState([]);
  const [sayfalama, setSayfalama] = useState({ mevcutSayfa: 1, toplamSayfa: 1, toplamKayit: 0 });
  const [istatistikler, setIstatistikler] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState('');

  const [arama, setArama] = useState('');
  const [gecikmeliArama, setGecikmeliArama] = useState('');
  const [ogunFiltre, setOgunFiltre] = useState('');
  const [tarihFiltre, setTarihFiltre] = useState('');
  const [sayfa, setSayfa] = useState(1);

  // Her tuş vuruşunda istek atmamak için aramayı 300 ms geciktir
  useEffect(() => {
    const zamanlayici = setTimeout(() => setGecikmeliArama(arama.trim()), 300);
    return () => clearTimeout(zamanlayici);
  }, [arama]);

  const verileriGetir = useCallback(async () => {
    setHata('');
    try {
      const [menuRes, istatistikRes] = await Promise.all([
        api.get('/menuler', {
          params: { arama: gecikmeliArama, ogun: ogunFiltre, tarih: tarihFiltre, sayfa, limit: 6 },
        }),
        api.get('/istatistikler').catch(() => ({ data: null })),
      ]);
      setMenuler(menuRes.data.veriler);
      setSayfalama(menuRes.data.sayfalama);
      setIstatistikler(istatistikRes.data);
    } catch (err) {
      console.error('Veriler alınırken hata:', err);
      setHata('Menüler yüklenemedi. Sunucunun çalıştığından emin olun.');
    } finally {
      setYukleniyor(false);
    }
  }, [gecikmeliArama, ogunFiltre, tarihFiltre, sayfa]);

  useEffect(() => {
    verileriGetir();
  }, [verileriGetir]);

  // Başka bir kullanıcı menü/puan eklediğinde listeyi canlı yenile
  useEffect(() => {
    const olaylar = [
      'yeni_menu_bildirimi',
      'menu_guncellendi_bildirimi',
      'menu_silindi_bildirimi',
      'yeni_degerlendirme_bildirimi',
      'degerlendirme_silindi_bildirimi',
    ];
    olaylar.forEach((olay) => socket.on(olay, verileriGetir));
    return () => olaylar.forEach((olay) => socket.off(olay, verileriGetir));
  }, [verileriGetir]);

  const filtreleriTemizle = () => {
    setArama('');
    setOgunFiltre('');
    setTarihFiltre('');
    setSayfa(1);
  };

  return (
    <>
      <div className="hero-banner">
        <div>
          <h1>Kampüs Yemekhane</h1>
          <p>Günlük menüleri incele, yemekleri puanla, görüşlerini paylaş.</p>
        </div>
        {!kullanici && (
          <Link to="/giris" className="btn btn-outline">
            Giriş Yap / Kayıt Ol
          </Link>
        )}
      </div>

      <section className="menus-section">
        <div className="section-title">
          <CalendarDays size={22} />
          <h2>Güncel Yemekhane Menüleri</h2>
        </div>

        <div className="filter-bar" role="search">
          <div className="search-input">
            <Search size={16} />
            <input
              type="search"
              aria-label="Yemek veya kategori ara"
              placeholder="Yemek veya kategori ara..."
              value={arama}
              onChange={(e) => {
                setArama(e.target.value);
                setSayfa(1);
              }}
            />
          </div>

          <select
            aria-label="Öğün filtresi"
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

          <input
            type="date"
            aria-label="Tarih filtresi"
            value={tarihFiltre}
            min="2024-01-01"
            max="2030-12-31"
            onChange={(e) => {
              setTarihFiltre(e.target.value);
              setSayfa(1);
            }}
          />

          <button type="button" onClick={filtreleriTemizle} className="btn btn-outline btn-sm">
            <RotateCcw size={14} />
            Temizle
          </button>
        </div>

        {hata && <div className="alert alert-error">{hata}</div>}

        {yukleniyor ? (
          <p className="loading-text">Menüler yükleniyor...</p>
        ) : menuler.length === 0 ? (
          <div className="empty-state">Bu kriterlere uygun yayınlanmış bir menü bulunmuyor.</div>
        ) : (
          <div className="menus-grid">
            {menuler.map((menu) => (
              <MenuCard key={menu.id} menu={menu} />
            ))}
          </div>
        )}

        {sayfalama.toplamSayfa > 1 && (
          <nav className="pagination-bar" aria-label="Sayfalama">
            <button
              className="btn btn-outline btn-sm"
              disabled={sayfalama.mevcutSayfa <= 1}
              onClick={() => setSayfa((s) => Math.max(1, s - 1))}
            >
              <ChevronLeft size={16} />
              Önceki
            </button>
            <span className="pagination-info">
              Sayfa {sayfalama.mevcutSayfa} / {sayfalama.toplamSayfa} ({sayfalama.toplamKayit} menü)
            </span>
            <button
              className="btn btn-outline btn-sm"
              disabled={sayfalama.mevcutSayfa >= sayfalama.toplamSayfa}
              onClick={() => setSayfa((s) => Math.min(sayfalama.toplamSayfa, s + 1))}
            >
              Sonraki
              <ChevronRight size={16} />
            </button>
          </nav>
        )}
      </section>

      <StatsPanel istatistikler={istatistikler} />
    </>
  );
};

export default MenuListesi;
