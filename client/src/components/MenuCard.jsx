import React, { useState } from 'react';
import { Calendar, Flame, Star, Tag, Send, Trash2 } from 'lucide-react';
import api from '../services/api';

const ogunEtiketi = (ogun) => {
  if (ogun === 'sabah') return 'Kahvaltı';
  if (ogun === 'ogle') return 'Öğle Yemeği';
  if (ogun === 'aksam') return 'Akşam Yemeği';
  return ogun || 'Öğle Yemeği';
};

const MenuCard = ({ menu, kullanici, onPuanVerildi, onMenuSil }) => {
  const [secilenYemekId, setSecilenYemekId] = useState(
    Array.isArray(menu.yemekler) && menu.yemekler.length > 0 ? menu.yemekler[0].id : ''
  );
  const [secilenPuan, setSecilenPuan] = useState(5);
  const [yorum, setYorum] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [mesaj, setMesaj] = useState({ tip: '', metin: '' });

  const tarihFormatla = (tarihStr) => {
    if (!tarihStr) return '';
    return new Date(tarihStr).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const puanGonder = async (e) => {
    e.preventDefault();
    if (!kullanici) return;

    const hedefYemekId = secilenYemekId || menu.yemekler?.[0]?.id;
    if (!hedefYemekId) {
      setMesaj({ tip: 'hata', metin: 'Puanlanacak yemek bulunamadı.' });
      return;
    }

    setGonderiliyor(true);
    setMesaj({ tip: '', metin: '' });

    try {
      await api.post('/degerlendirmeler', {
        yemek_id: Number(hedefYemekId),
        puan: Number(secilenPuan),
        yorum: yorum.trim() || null,
      });

      setMesaj({ tip: 'basari', metin: 'Değerlendirmeniz kaydedildi!' });
      setYorum('');
      if (onPuanVerildi) onPuanVerildi();
    } catch (err) {
      setMesaj({
        tip: 'hata',
        metin:
          err.response?.data?.hata ||
          err.response?.data?.mesaj ||
          'Puan gönderilirken hata oluştu.',
      });
    } finally {
      setGonderiliyor(false);
    }
  };

  const silmeIslemi = async () => {
    if (!window.confirm('Bu menüyü silmek istediğinize emin misiniz?')) return;
    try {
      await api.delete(`/menuler/${menu.id}`);
      if (onMenuSil) onMenuSil(menu.id);
    } catch (err) {
      alert(err.response?.data?.hata || 'Menü silinemedi.');
    }
  };

  const toplamKalori = Array.isArray(menu.yemekler)
    ? menu.yemekler.reduce((toplam, y) => toplam + (Number(y.kalori) || 0), 0)
    : 0;

  const yoneticiMi =
    kullanici?.role === 'admin' ||
    kullanici?.rol === 'admin' ||
    kullanici?.rol === 'yonetici';

  return (
    <div className="menu-card">
      <div className="menu-card-header">
        <div>
          <span className="ogun-badge">{ogunEtiketi(menu.ogun)}</span>
          <div className="menu-date">
            <Calendar size={15} />
            <span>{tarihFormatla(menu.tarih)}</span>
          </div>
        </div>

        <div className="menu-meta">
          <span className="calorie-badge">
            <Flame size={15} />
            {toplamKalori} kcal
          </span>
          {yoneticiMi && (
            <button onClick={silmeIslemi} className="btn-icon-danger" title="Menüyü Sil">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      <ul className="meal-list">
        {Array.isArray(menu.yemekler) && menu.yemekler.length > 0 ? (
          menu.yemekler.map((yemek, idx) => (
            <li key={yemek.id || idx} className="meal-item">
              <div className="meal-main">
                <span className="meal-name">{yemek.ad}</span>
                {yemek.kalori && <span className="meal-cal">{yemek.kalori} kcal</span>}
              </div>
              <div className="meal-allergen">
                <Tag size={12} />
                <span>{yemek.kategori || 'Ana Yemek'}</span>
                {Number(yemek.ortalama_puan) > 0 && (
                  <span> · ★ {Number(yemek.ortalama_puan).toFixed(1)} ({yemek.puan_sayisi})</span>
                )}
              </div>
            </li>
          ))
        ) : (
          <li className="meal-empty">Bu menüye henüz yemek detayı eklenmemiş.</li>
        )}
      </ul>

      {kullanici && Array.isArray(menu.yemekler) && menu.yemekler.length > 0 && (
        <form onSubmit={puanGonder} className="rating-form">
          {menu.yemekler.length > 1 && (
            <select
              value={secilenYemekId}
              onChange={(e) => setSecilenYemekId(e.target.value)}
              style={{ marginBottom: '0.5rem', width: '100%' }}
            >
              {menu.yemekler.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.ad}
                </option>
              ))}
            </select>
          )}

          <div className="rating-stars">
            {[1, 2, 3, 4, 5].map((sayi) => (
              <button
                type="button"
                key={sayi}
                className={`star-btn ${secilenPuan >= sayi ? 'active' : ''}`}
                onClick={() => setSecilenPuan(sayi)}
              >
                <Star
                  size={18}
                  fill={secilenPuan >= sayi ? '#f59e0b' : 'none'}
                  color={secilenPuan >= sayi ? '#f59e0b' : '#94a3b8'}
                />
              </button>
            ))}
          </div>

          <div className="rating-input-row">
            <input
              type="text"
             placeholder="Yorumunuz (isteğe bağlı)"
              value={yorum}
              onChange={(e) => setYorum(e.target.value)}
            />
            <button type="submit" disabled={gonderiliyor} className="btn btn-primary btn-sm">
              <Send size={14} />
              Gönder
            </button>
          </div>

          {mesaj.metin && (
            <div className={`mini-alert ${mesaj.tip === 'hata' ? 'error' : 'success'}`}>
              {mesaj.metin}
            </div>
          )}
        </form>
      )}
    </div>
  );
};

export default MenuCard;