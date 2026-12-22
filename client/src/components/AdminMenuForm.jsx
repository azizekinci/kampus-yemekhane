import React, { useState } from 'react';
import { PlusCircle, Trash, CheckCircle } from 'lucide-react';
import api, { hataMesaji } from '../services/api';
import { yerelTarih } from '../utils';

const bosYemek = () => ({ id: null, ad: '', kalori: '', kategori: '' });

// Menü ekleme ve düzenleme formu.
// mevcutMenu verilirse düzenleme (PUT), verilmezse ekleme (POST) yapar.
const AdminMenuForm = ({ mevcutMenu, onKaydedildi }) => {
  const duzenlemeModu = Boolean(mevcutMenu);

  const [tarih, setTarih] = useState(mevcutMenu ? yerelTarih(mevcutMenu.tarih) : yerelTarih());
  const [ogun, setOgun] = useState(mevcutMenu?.ogun || 'ogle');
  const [yemekler, setYemekler] = useState(
    mevcutMenu?.yemekler?.length
      ? mevcutMenu.yemekler.map((y) => ({
          id: y.id,
          ad: y.ad,
          kalori: y.kalori ?? '',
          kategori: y.kategori || '',
        }))
      : [bosYemek()]
  );
  const [yukleniyor, setYukleniyor] = useState(false);
  const [bildirim, setBildirim] = useState({ tip: '', metin: '' });

  const yemekSatiriEkle = () => setYemekler([...yemekler, bosYemek()]);

  const yemekSatiriSil = (index) => {
    if (yemekler.length === 1) return;
    setYemekler(yemekler.filter((_, i) => i !== index));
  };

  const yemekGuncelle = (index, alan, deger) => {
    if (alan === 'kalori' && Number(deger) < 0) return;
    setYemekler(yemekler.map((y, i) => (i === index ? { ...y, [alan]: deger } : y)));
  };

  const formuGonder = async (e) => {
    e.preventDefault();
    setBildirim({ tip: '', metin: '' });

    const gecerliYemekler = yemekler
      .filter((y) => y.ad.trim() !== '')
      .map((y) => ({
        ...(y.id ? { id: y.id } : {}),
        ad: y.ad.trim(),
        kalori: y.kalori !== '' ? Number(y.kalori) : null,
        kategori: y.kategori.trim() || 'Ana Yemek',
      }));

    if (gecerliYemekler.length === 0) {
      setBildirim({ tip: 'hata', metin: 'En az bir yemek adı girmelisiniz.' });
      return;
    }

    setYukleniyor(true);
    try {
      const govde = { tarih, ogun, yemekler: gecerliYemekler };
      const res = duzenlemeModu
        ? await api.put(`/menuler/${mevcutMenu.id}`, govde)
        : await api.post('/menuler', govde);

      onKaydedildi?.(res.data.menu);
    } catch (err) {
      setBildirim({ tip: 'hata', metin: hataMesaji(err, 'Menü kaydedilirken hata oluştu.') });
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="admin-panel">
      <h1>{duzenlemeModu ? 'Menüyü Düzenle' : 'Yeni Günlük Menü Yayınla'}</h1>

      {bildirim.metin && (
        <div className={`alert ${bildirim.tip === 'hata' ? 'alert-error' : 'alert-success'}`}>
          {bildirim.metin}
        </div>
      )}

      <form onSubmit={formuGonder} className="admin-form">
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="menuTarih">Tarih</label>
            <input
              id="menuTarih"
              type="date"
              required
              value={tarih}
              min="2024-01-01"
              max="2030-12-31"
              onChange={(e) => setTarih(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="menuOgun">Öğün</label>
            <select id="menuOgun" value={ogun} onChange={(e) => setOgun(e.target.value)}>
              <option value="sabah">Kahvaltı</option>
              <option value="ogle">Öğle Yemeği</option>
              <option value="aksam">Akşam Yemeği</option>
            </select>
          </div>
        </div>

        <fieldset className="meals-builder">
          <legend>Yemek Listesi</legend>
          {yemekler.map((yemek, idx) => (
            <div key={yemek.id ?? `yeni-${idx}`} className="meal-input-row">
              <input
                type="text"
                required
                maxLength={150}
                aria-label="Yemek adı"
                placeholder="Yemek adı (Örn: Mercimek Çorbası)"
                value={yemek.ad}
                onChange={(e) => yemekGuncelle(idx, 'ad', e.target.value)}
              />
              <input
                type="number"
                min="0"
                max="5000"
                step="1"
                aria-label="Kalori"
                placeholder="Kalori (kcal)"
                value={yemek.kalori}
                onChange={(e) => yemekGuncelle(idx, 'kalori', e.target.value)}
              />
              <input
                type="text"
                maxLength={50}
                aria-label="Kategori"
                placeholder="Kategori (Örn: Ana Yemek, Çorba)"
                value={yemek.kategori}
                onChange={(e) => yemekGuncelle(idx, 'kategori', e.target.value)}
              />
              {yemekler.length > 1 && (
                <button
                  type="button"
                  onClick={() => yemekSatiriSil(idx)}
                  className="btn-icon-danger"
                  title="Satırı Sil"
                  aria-label="Satırı Sil"
                >
                  <Trash size={16} />
                </button>
              )}
            </div>
          ))}

          <button type="button" onClick={yemekSatiriEkle} className="btn btn-outline btn-sm">
            <PlusCircle size={15} />
            Yemek Satırı Ekle
          </button>
        </fieldset>

        <button type="submit" disabled={yukleniyor} className="btn btn-primary">
          <CheckCircle size={16} />
          {yukleniyor ? 'Kaydediliyor...' : duzenlemeModu ? 'Değişiklikleri Kaydet' : 'Menüyü Yayınla'}
        </button>
      </form>
    </div>
  );
};

export default AdminMenuForm;
