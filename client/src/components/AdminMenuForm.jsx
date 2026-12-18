import React, { useState } from 'react';
import { PlusCircle, Trash, CheckCircle } from 'lucide-react';
import api from '../services/api';

const AdminMenuForm = ({ onMenuEklendi }) => {
  const [tarih, setTarih] = useState(new Date().toISOString().split('T')[0]);
  const [ogun, setOgun] = useState('ogle');
  const [yemekler, setYemekler] = useState([
    { ad: '', kalori: '', kategori: '' },
  ]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [bildirim, setBildirim] = useState({ tip: '', metin: '' });

  const yemekSatiriEkle = () => {
    setYemekler([...yemekler, { ad: '', kalori: '', kategori: '' }]);
  };

  const yemekSatiriSil = (index) => {
    if (yemekler.length === 1) return;
    setYemekler(yemekler.filter((_, i) => i !== index));
  };

  const yemekGuncelle = (index, alan, deger) => {
    const kopya = [...yemekler];
    if (alan === 'kalori' && Number(deger) < 0) return;
    kopya[index][alan] = deger;
    setYemekler(kopya);
  };

  const formuGonder = async (e) => {
    e.preventDefault();
    setBildirim({ tip: '', metin: '' });

    const gecerliYemekler = yemekler
      .filter((y) => y.ad.trim() !== '')
      .map((y) => ({
        ad: y.ad.trim(),
        kalori: y.kalori !== '' ? Math.max(0, Number(y.kalori)) : null,
        kategori: y.kategori.trim() || 'Ana Yemek',
      }));

    if (gecerliYemekler.length === 0) {
      setBildirim({ tip: 'hata', metin: 'En az bir yemek adı girmelisiniz.' });
      return;
    }

    setYukleniyor(true);
    try {
      await api.post('/menuler', {
        tarih,
        ogun,
        yemekler: gecerliYemekler,
      });

      setBildirim({ tip: 'basari', metin: 'Yeni menü başarıyla yayınlandı!' });
      setYemekler([{ ad: '', kalori: '', kategori: '' }]);
      if (onMenuEklendi) onMenuEklendi();
    } catch (err) {
      setBildirim({
        tip: 'hata',
        metin:
          err.response?.data?.hata ||
          err.response?.data?.mesaj ||
          'Menü eklenirken hata oluştu.',
      });
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="admin-panel">
      <h3>Yeni Günlük Menü Yayınla</h3>

      {bildirim.metin && (
        <div className={`alert ${bildirim.tip === 'hata' ? 'alert-error' : 'alert-success'}`}>
          {bildirim.metin}
        </div>
      )}

      <form onSubmit={formuGonder} className="admin-form">
        <div className="form-row">
          <div className="form-group">
            <label>Tarih</label>
   <div style={{ position: 'relative' }}>
  <input
    type="text"
    required
    readOnly
    value={tarih ? tarih.split('-').reverse().join('.') : ''}
    placeholder="gg.aa.yyyy"
    onClick={() => document.getElementById('gizli-takvim').showPicker()}
    style={{ width: '100%', cursor: 'pointer', backgroundColor: '#fff' }}
  />
  <input
    id="gizli-takvim"
    type="date"
    value={tarih}
    min="2024-01-01"
    max="2030-12-31"
    onChange={(e) => setTarih(e.target.value)}
    style={{
      position: 'absolute',
      opacity: 0,
      pointerEvents: 'none',
      width: 0,
      height: 0,
    }}
  />
</div>
          </div>

          <div className="form-group">
            <label>Öğün</label>
            <select value={ogun} onChange={(e) => setOgun(e.target.value)}>
           <option value="sabah">Kahvaltı</option>
           <option value="ogle">Öğle Yemeği</option>
           <option value="aksam">Akşam Yemeği</option>
             </select>
         </div>
        </div>

        <div className="meals-builder">
          <label>Yemek Listesi</label>
          {yemekler.map((yemek, idx) => (
            <div key={idx} className="meal-input-row">
              <input
                type="text"
                required
                placeholder="Yemek adı (Örn: Mercimek Çorbası)"
                value={yemek.ad}
                onChange={(e) => yemekGuncelle(idx, 'ad', e.target.value)}
              />
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Kalori (kcal)"
                value={yemek.kalori}
                onChange={(e) => yemekGuncelle(idx, 'kalori', e.target.value)}
              />
              <input
                type="text"
                placeholder="Kategori (Örn:Ana Yemek, Ara Sıcak)"
                value={yemek.kategori}
                onChange={(e) => yemekGuncelle(idx, 'kategori', e.target.value)}
              />
              {yemekler.length > 1 && (
                <button
                  type="button"
                  onClick={() => yemekSatiriSil(idx)}
                  className="btn-icon-danger"
                  title="Satırı Sil"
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
        </div>

        <button type="submit" disabled={yukleniyor} className="btn btn-primary">
          <CheckCircle size={16} />
          {yukleniyor ? 'Yayınlanıyor...' : 'Menüyü Yayınla'}
        </button>
      </form>
    </div>
  );
};

export default AdminMenuForm;