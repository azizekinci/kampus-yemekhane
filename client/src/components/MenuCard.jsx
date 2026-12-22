import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Flame, Tag, ArrowRight } from 'lucide-react';
import { ogunEtiketi, tarihFormatla } from '../utils';

// Listede tek bir menünün özet kartı; detay sayfasına bağlantı verir
const MenuCard = ({ menu }) => {
  const yemekler = Array.isArray(menu.yemekler) ? menu.yemekler : [];
  const toplamKalori = yemekler.reduce((toplam, y) => toplam + (Number(y.kalori) || 0), 0);

  return (
    <article className="menu-card">
      <div className="menu-card-header">
        <div>
          <span className="ogun-badge">{ogunEtiketi(menu.ogun)}</span>
          <div className="menu-date">
            <Calendar size={15} />
            <time dateTime={menu.tarih}>{tarihFormatla(menu.tarih)}</time>
          </div>
        </div>
        <span className="calorie-badge">
          <Flame size={15} />
          {toplamKalori} kcal
        </span>
      </div>

      <ul className="meal-list">
        {yemekler.length > 0 ? (
          yemekler.map((yemek) => (
            <li key={yemek.id} className="meal-item">
              <div className="meal-main">
                <span className="meal-name">{yemek.ad}</span>
                {yemek.kalori != null && <span className="meal-cal">{yemek.kalori} kcal</span>}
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
          <li className="meal-empty">Bu menüye henüz yemek eklenmemiş.</li>
        )}
      </ul>

      <Link to={`/menu/${menu.id}`} className="btn btn-outline btn-sm btn-full">
        Detay ve Puanla
        <ArrowRight size={14} />
      </Link>
    </article>
  );
};

export default MenuCard;
