import React from 'react';
import { BarChart3, Award, MessageSquare, UtensilsCrossed } from 'lucide-react';

const StatsPanel = ({ istatistikler }) => {
  if (!istatistikler) return null;

  const {
    genel_ozet = {},
    en_begenilen_yemekler = [],
    gunluk_ortalamalar = [],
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
            <span className="stat-value">{genel_ozet.toplam_menu ?? 0}</span>
            <span className="stat-label">Toplam Menü</span>
          </div>
        </div>

        <div className="stat-box">
          <MessageSquare size={20} />
          <div>
            <span className="stat-value">{genel_ozet.toplam_degerlendirme ?? 0}</span>
            <span className="stat-label">Toplam Değerlendirme</span>
          </div>
        </div>

        <div className="stat-box">
          <Award size={20} />
          <div>
            <span className="stat-value">
              {genel_ozet.genel_ortalama
                ? Number(genel_ozet.genel_ortalama).toFixed(1)
                : '0.0'}
            </span>
            <span className="stat-label">Genel Ortalama Puan</span>
          </div>
        </div>
      </div>

      {en_begenilen_yemekler.length > 0 && (
        <div className="top-meals-card">
          <h3>En Çok Beğenilen Yemekler</h3>
          <ul className="top-meals-list">
            {en_begenilen_yemekler.map((item, idx) => (
              <li key={idx} className="top-meal-row">
                <span>
                  <strong>#{idx + 1}</strong> {item.yemek_adi}
                </span>
                <span className="top-meal-score">
                  ★ {Number(item.ortalama_puan).toFixed(1)} ({item.oy_sayisi} oy)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {gunluk_ortalamalar.length > 0 && (
        <div className="top-meals-card">
          <h3>Son Günlük Ortalamalar</h3>
          <ul className="top-meals-list">
            {gunluk_ortalamalar.map((gun, idx) => (
              <li key={idx} className="top-meal-row">
                <span>
                  {new Date(gun.tarih).toLocaleDateString('tr-TR')} ({gun.ogun})
                </span>
                <span className="top-meal-score">
                  ★ {Number(gun.ortalama_puan).toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default StatsPanel;