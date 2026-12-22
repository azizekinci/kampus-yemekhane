import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Flame, Pencil, Trash2 } from 'lucide-react';
import api, { hataMesaji } from '../services/api';
import socket from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { ogunEtiketi, tarihFormatla } from '../utils';
import YemekDegerlendirme from '../components/YemekDegerlendirme';

// Ekran 3: Menü detayı - yemekler, yorumlar ve puanlama
const MenuDetay = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { yoneticiMi } = useAuth();
  const [menu, setMenu] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState('');
  const [yenilemeSayaci, setYenilemeSayaci] = useState(0);

  const menuyuGetir = useCallback(async () => {
    try {
      const res = await api.get(`/menuler/${id}`);
      setMenu(res.data);
      setHata('');
    } catch (err) {
      setHata(hataMesaji(err, 'Menü yüklenemedi.'));
    } finally {
      setYukleniyor(false);
    }
  }, [id]);

  useEffect(() => {
    menuyuGetir();
  }, [menuyuGetir]);

  // Bu menüye ait canlı değişiklikleri dinle
  useEffect(() => {
    const yenile = () => {
      menuyuGetir();
      setYenilemeSayaci((s) => s + 1);
    };
    const silindi = (veri) => {
      if (String(veri?.menuId) === String(id)) {
        setMenu(null);
        setHata('Bu menü yönetici tarafından kaldırıldı.');
      }
    };
    socket.on('yeni_degerlendirme_bildirimi', yenile);
    socket.on('degerlendirme_silindi_bildirimi', yenile);
    socket.on('menu_guncellendi_bildirimi', yenile);
    socket.on('menu_silindi_bildirimi', silindi);
    return () => {
      socket.off('yeni_degerlendirme_bildirimi', yenile);
      socket.off('degerlendirme_silindi_bildirimi', yenile);
      socket.off('menu_guncellendi_bildirimi', yenile);
      socket.off('menu_silindi_bildirimi', silindi);
    };
  }, [id, menuyuGetir]);

  const menuyuSil = async () => {
    if (!window.confirm('Bu menüyü ve tüm değerlendirmelerini silmek istediğinize emin misiniz?')) return;
    try {
      await api.delete(`/menuler/${id}`);
      navigate('/');
    } catch (err) {
      alert(hataMesaji(err, 'Menü silinemedi.'));
    }
  };

  if (yukleniyor) return <p className="loading-text">Menü yükleniyor...</p>;

  if (hata || !menu) {
    return (
      <div className="empty-state">
        <p>{hata || 'Menü bulunamadı.'}</p>
        <Link to="/" className="btn btn-outline btn-sm">
          <ArrowLeft size={14} /> Menülere dön
        </Link>
      </div>
    );
  }

  const toplamKalori = menu.yemekler.reduce((t, y) => t + (Number(y.kalori) || 0), 0);

  return (
    <article className="detail-page">
      <Link to="/" className="btn-link back-link">
        <ArrowLeft size={14} /> Tüm menüler
      </Link>

      <header className="detail-header">
        <div>
          <span className="ogun-badge">{ogunEtiketi(menu.ogun)}</span>
          <h1 className="menu-date detail-title">
            <Calendar size={20} />
            <time dateTime={menu.tarih}>{tarihFormatla(menu.tarih)}</time>
          </h1>
          <span className="calorie-badge">
            <Flame size={15} /> Toplam {toplamKalori} kcal
          </span>
        </div>

        {yoneticiMi && (
          <div className="detail-actions">
            <Link to={`/yonetim/menu/${menu.id}/duzenle`} className="btn btn-outline btn-sm">
              <Pencil size={14} /> Düzenle
            </Link>
            <button onClick={menuyuSil} className="btn btn-danger btn-sm">
              <Trash2 size={14} /> Sil
            </button>
          </div>
        )}
      </header>

      {menu.yemekler.length === 0 ? (
        <div className="empty-state">Bu menüye henüz yemek eklenmemiş.</div>
      ) : (
        <div className="detail-meals">
          {menu.yemekler.map((yemek) => (
            <YemekDegerlendirme
              key={yemek.id}
              yemek={yemek}
              yenilemeSayaci={yenilemeSayaci}
              onDegisti={menuyuGetir}
            />
          ))}
        </div>
      )}
    </article>
  );
};

export default MenuDetay;
