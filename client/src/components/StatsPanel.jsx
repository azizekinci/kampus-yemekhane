import React from 'react';
import { BarChart3, Award, MessageSquare, UtensilsCrossed, Users } from 'lucide-react';

const StatsPanel = ({ istatistikler }) => {
  if (!istatistikler) return null;

  const {
    ozet = {},
    enYuksekPuanliYemekler = [],
    kategoriIstatistikleri = [],
    sonDegerlendirmeler = [],
  } = istatistikler;

  return (
    <section className="stats-section">
      <div className="section-title">
        <BarChart3 size={22} />
        <h2>Yemekhane İstatistikleri</h2>
      </div>

      <div className="stats-summary-grid">
        <div className="stat-box">
          <UtensilsCrossed size={20} />
          <div>
            <span className="stat-value">{ozet.toplam_menu ?? 0}</span>
            <span className="stat-label">Toplam Menü</span>
          </div>
        </div>

        <div className="stat-box">
          <MessageSquare size={20} />
          <div>
            <span className="stat-value">{ozet.toplam_degerlendirme ?? 0}</span>
            <span className="stat-label">Toplam Değerlendirme</span>
          </div>
        </div>

        <div className="stat-box">
          <Award size={20} />
          <div>
            <span className="stat-value">
              {ozet.genel_ortalama_puan
                ? Number(ozet.genel_ortalama_puan).toFixed(1)
                : '0.0'}
            </span>
            <span className="stat-label">Genel Ortalama Puan</span>
          </div>
        </div>

        <div className="stat-box">
          <Users size={20} />
          <div>
            <span className="stat-value">{ozet.toplam_ogrenci ?? 0}</span>
            <span className="stat-label">Kayıtlı Öğrenci</span>
          </div>
        </div>
      </div>

      {enYuksekPuanliYemekler.length > 0 && (
        <div className="top-meals-card">
          <h3>En Çok Beğenilen Yemekler</h3>
          <ul className="top-meals-list">
            {enYuksekPuanliYemekler.map((item, idx) => (
              <li key={item.id || idx} className="top-meal-row">
                <span>
                  <strong>#{idx + 1}</strong> {item.ad}
                </span>
                <span className="top-meal-score">
                  ★ {Number(item.ortalama_puan).toFixed(1)} ({item.puan_sayisi} oy)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {kategoriIstatistikleri.length > 0 && (
        <div className="top-meals-card">
          <h3>Kategori Ortalamaları</h3>
          <ul className="top-meals-list">
            {kategoriIstatistikleri.map((kat, idx) => (
              <li key={idx} className="top-meal-row">
                <span>
                  {kat.kategori} ({kat.yemek_sayisi} yemek)
                </span>
                <span className="top-meal-score">
                  ★ {Number(kat.ortalama_puan).toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sonDegerlendirmeler.length > 0 && (
        <div className="top-meals-card">
          <h3>Son Değerlendirmeler</h3>
          <ul className="top-meals-list">
            {sonDegerlendirmeler.map((d) => (
              <li key={d.id} className="top-meal-row">
                <span>
                  <strong>{d.kullanici_adi}</strong> · {d.yemek_adi}
                  {d.yorum && <> — “{d.yorum}”</>}
                </span>
                <span className="top-meal-score">{'★'.repeat(d.puan)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default StatsPanel;