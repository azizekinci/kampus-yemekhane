import React, { useState } from 'react';
import { Calendar, Flame, Star, AlertCircle, Send, Trash2 } from 'lucide-react';
import api from '../services/api';

const MenuCard = ({ menu, kullanici, onPuanVerildi, onMenuSil }) => {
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

    setGonderiliyor(true);
    setMesaj({ tip: '', metin: '' });

    try {
      await api.post('/degerlendirmeler', {
        menu_id: menu.id,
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

  return (
    <div className="menu-card">
      <div className="menu-card-header">
        <div>
          <span className="ogun-badge">{menu.ogun || 'Öğle Yemeği'}</span>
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
          <span className="rating-badge">
            <Star size={15} fill="#f59e0b" color="#f59e0b" />
            {menu.ortalama_puan ? Number(menu.ortalama_puan).toFixed(1) : 'Yeni'}
          </span>
          {kullanici?.rol === 'admin' && (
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
                <span className="meal-name">{yemek.yemek_adi}</span>
                {yemek.kalori && <span className="meal-cal">{yemek.kalori} kcal</span>}
              </div>
              {yemek.alerjenler && (
                <div className="meal-allergen">
                  <AlertCircle size={12} />
                  <span>Alerjen: {yemek.alerjenler}</span>
                </div>
              )}
            </li>
          ))
        ) : (
          <li className="meal-empty">Bu menüye henüz yemek detayı eklenmemiş.</li>
        )}
      </ul>

      {kullanici && (
        <form onSubmit={puanGonder} className="rating-form">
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
              placeholder="Yemek hakkındaki yorumunuz (isteğe bağlı)..."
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