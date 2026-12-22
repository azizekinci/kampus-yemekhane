import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Send, Trash2, Tag } from 'lucide-react';
import api, { hataMesaji } from '../services/api';
import { useAuth } from '../context/AuthContext';

// Detay sayfasında tek bir yemeğin yorumları ve puan verme formu
const YemekDegerlendirme = ({ yemek, yenilemeSayaci, onDegisti }) => {
  const { kullanici, yoneticiMi } = useAuth();
  const [degerlendirmeler, setDegerlendirmeler] = useState([]);
  const [secilenPuan, setSecilenPuan] = useState(5);
  const [yorum, setYorum] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [mesaj, setMesaj] = useState({ tip: '', metin: '' });
  const formDolduruldu = useRef(false);

  const yorumlariGetir = useCallback(async () => {
    try {
      const res = await api.get(`/degerlendirmeler/yemek/${yemek.id}`);
      setDegerlendirmeler(res.data.degerlendirmeler);

      // Daha önce puan verdiyse formu bir kez o değerlerle doldur
      // (canlı yenilemelerde kullanıcının yazdığı metin silinmesin diye yalnızca ilk seferde)
      const onceki = kullanici && res.data.degerlendirmeler.find((d) => d.kullanici_id === kullanici.id);
      if (onceki && !formDolduruldu.current) {
        setSecilenPuan(onceki.puan);
        setYorum(onceki.yorum || '');
        formDolduruldu.current = true;
      }
    } catch {
      setDegerlendirmeler([]);
    }
  }, [yemek.id, kullanici]);

  useEffect(() => {
    yorumlariGetir();
  }, [yorumlariGetir, yenilemeSayaci]);

  const benimDegerlendirmem = kullanici
    ? degerlendirmeler.find((d) => d.kullanici_id === kullanici.id)
    : null;

  const puanGonder = async (e) => {
    e.preventDefault();
    setGonderiliyor(true);
    setMesaj({ tip: '', metin: '' });
    try {
      await api.post('/degerlendirmeler', {
        yemek_id: yemek.id,
        puan: secilenPuan,
        yorum: yorum.trim() || null,
      });
      setMesaj({ tip: 'basari', metin: 'Değerlendirmeniz kaydedildi!' });
      await yorumlariGetir();
      onDegisti?.();
    } catch (err) {
      setMesaj({ tip: 'hata', metin: hataMesaji(err, 'Puan gönderilirken hata oluştu.') });
    } finally {
      setGonderiliyor(false);
    }
  };

  const degerlendirmeSil = async (degerlendirmeId) => {
    if (!window.confirm('Bu değerlendirmeyi silmek istediğinize emin misiniz?')) return;
    try {
      await api.delete(`/degerlendirmeler/${degerlendirmeId}`);
      if (degerlendirmeId === benimDegerlendirmem?.id) {
        setYorum('');
        setSecilenPuan(5);
      }
      await yorumlariGetir();
      onDegisti?.();
    } catch (err) {
      alert(hataMesaji(err, 'Değerlendirme silinemedi.'));
    }
  };

  return (
    <section className="menu-card meal-detail-card">
      <div className="meal-detail-head">
        <div>
          <h2 className="meal-name">{yemek.ad}</h2>
          <div className="meal-allergen">
            <Tag size={12} />
            <span>{yemek.kategori || 'Ana Yemek'}</span>
            {yemek.kalori != null && <span> · {yemek.kalori} kcal</span>}
          </div>
        </div>
        <span className="top-meal-score">
          ★ {Number(yemek.ortalama_puan).toFixed(1)} ({yemek.puan_sayisi} oy)
        </span>
      </div>

      {kullanici ? (
        <form onSubmit={puanGonder} className="rating-form">
          <div className="rating-stars" role="radiogroup" aria-label={`${yemek.ad} için puan`}>
            {[1, 2, 3, 4, 5].map((sayi) => (
              <button
                type="button"
                key={sayi}
                role="radio"
                aria-checked={secilenPuan === sayi}
                aria-label={`${sayi} yıldız`}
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
              maxLength={500}
              aria-label="Yorum"
              placeholder="Yorumunuz (isteğe bağlı)"
              value={yorum}
              onChange={(e) => setYorum(e.target.value)}
            />
            <button type="submit" disabled={gonderiliyor} className="btn btn-primary btn-sm">
              <Send size={14} />
              {benimDegerlendirmem ? 'Güncelle' : 'Gönder'}
            </button>
          </div>
          {mesaj.metin && (
            <div className={`mini-alert ${mesaj.tip === 'hata' ? 'error' : 'success'}`}>{mesaj.metin}</div>
          )}
        </form>
      ) : (
        <p className="meal-empty">
          Puan vermek için <Link to="/giris">giriş yapın</Link>.
        </p>
      )}

      <ul className="review-list">
        {degerlendirmeler.length === 0 ? (
          <li className="meal-empty">Henüz değerlendirme yok.</li>
        ) : (
          degerlendirmeler.map((d) => (
            <li key={d.id} className="review-item">
              <div className="review-head">
                <strong>{d.kullanici_adi}</strong>
                <span className="top-meal-score">{'★'.repeat(d.puan)}</span>
                {(yoneticiMi || d.kullanici_id === kullanici?.id) && (
                  <button
                    type="button"
                    className="btn-icon-danger"
                    title="Değerlendirmeyi sil"
                    aria-label="Değerlendirmeyi sil"
                    onClick={() => degerlendirmeSil(d.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              {/* React metni otomatik olarak kodlar (escape); XSS'e karşı güvenlidir */}
              {d.yorum && <p className="review-text">{d.yorum}</p>}
            </li>
          ))
        )}
      </ul>
    </section>
  );
};

export default YemekDegerlendirme;
