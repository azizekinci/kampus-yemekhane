import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api, { hataMesaji } from '../services/api';
import AdminMenuForm from '../components/AdminMenuForm';

// Ekran 4: Menü ekleme (/yonetim/menu/yeni) ve düzenleme (/yonetim/menu/:id/duzenle)
const MenuFormSayfasi = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const duzenlemeModu = Boolean(id);

  const [mevcutMenu, setMevcutMenu] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(duzenlemeModu);
  const [hata, setHata] = useState('');

  useEffect(() => {
    if (!duzenlemeModu) return;
    api
      .get(`/menuler/${id}`)
      .then((res) => setMevcutMenu(res.data))
      .catch((err) => setHata(hataMesaji(err, 'Menü yüklenemedi.')))
      .finally(() => setYukleniyor(false));
  }, [id, duzenlemeModu]);

  if (yukleniyor) return <p className="loading-text">Menü yükleniyor...</p>;
  if (hata) return <div className="alert alert-error">{hata}</div>;

  return (
    <section>
      <Link to={duzenlemeModu ? `/menu/${id}` : '/'} className="btn-link back-link">
        <ArrowLeft size={14} /> Geri dön
      </Link>
      <AdminMenuForm
        key={mevcutMenu?.id ?? 'yeni'}
        mevcutMenu={mevcutMenu}
        onKaydedildi={(menu) => navigate(`/menu/${menu.id}`)}
      />
    </section>
  );
};

export default MenuFormSayfasi;
