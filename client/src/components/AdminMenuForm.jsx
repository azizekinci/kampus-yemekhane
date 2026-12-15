import React, { useState } from 'react';
import { PlusCircle, Trash, CheckCircle } from 'lucide-react';
import api from '../services/api';

const AdminMenuForm = ({ onMenuEklendi }) => {
  const [tarih, setTarih] = useState(new Date().toISOString().split('T')[0]);
  const [ogun, setOgun] = useState('Öğle Yemeği');
  const [yemekler, setYemekler] = useState([
    { yemek_adi: '', kalori: '', alerjenler: '' },
  ]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [bildirim, setBildirim] = useState({ tip: '', metin: '' });

  const yemekSatiriEkle = () => {
    setYemekler([...yemekler, { yemek_adi: '', kalori: '', alerjenler: '' }]);
  };

  const yemekSatiriSil = (index) => {
    if (yemekler.length === 1) return;
    setYemekler(yemekler.filter((_, i) => i !== index));
  };

  const yemekGuncelle = (index, alan, deger) => {
    const kopya = [...yemekler];
    kopya[index][alan] = deger;
    setYemekler(kopya);
  };

  const formuGonder = async (e) => {
    e.preventDefault();
    setBildirim({ tip: '', metin: '' });

    const gecerliYemekler = yemekler
      .filter((y) => y.yemek_adi.trim() !== '')
      .map((y) => ({
        yemek_adi: y.yemek_adi.trim(),
        kalori: y.kalori ? Number(y.kalori) : null,
        alerjenler: y.alerjenler.trim() || null,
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
      setYemekler([{ yemek_adi: '', kalori: '', alerjenler: '' }]);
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
            <input
              type="date"
              required
              value={tarih}
              onChange={(e) => setTarih(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Öğün</label>
            <select value={ogun} onChange={(e) => setOgun(e.target.value)}>
              <option value="Öğle Yemeği">Öğle Yemeği</option>
              <option value="Akşam Yemeği">Akşam Yemeği</option>
              <option value="Kahvaltı">Kahvaltı</option>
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
                value={yemek.yemek_adi}
                onChange={(e) => yemekGuncelle(idx, 'yemek_adi', e.target.value)}
              />
              <input
                type="number"
                placeholder="Kalori (kcal)"
                value={yemek.kalori}
                onChange={(e) => yemekGuncelle(idx, 'kalori', e.target.value)}
              />
              <input
                type="text"
                placeholder="Alerjenler (Örn: Gluten, Süt)"
                value={yemek.alerjenler}
                onChange={(e) => yemekGuncelle(idx, 'alerjenler', e.target.value)}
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