/**
 * PCHelper — Главная витрина: категории комплектующих, недорогие
 * товары и готовые сборки. Данные приходят из каталога и Supabase.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { getCategories, getPrebuilt, getProducts, money } from '../api.js';
import ImageWithStatus from '../components/ImageWithStatus.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useAutoRefresh } from '../useAutoRefresh.js';
import { plural } from '../utils/plural.js';
import React from 'react';

/**
 * Главная страница: витрина категорий, популярные товары и готовые сборки.
 *
 * Данные загружаются тремя независимыми запросами; если один из них
 * не ответил, страница всё равно показывает остальные блоки.
 */
export default function Home() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [prebuilt, setPrebuilt] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    // Три независимых запроса идут параллельно: категории, товары, сборки.
    let alive = true;
    setLoading(true);
    setError('');

    Promise.all([
      getCategories(),
      getProducts({ limit: 8, sort: 'price_asc' }),
      getPrebuilt(),
    ])
      .then(([categoryData, productData, prebuiltData]) => {
        if (!alive) return;
        setCategories(categoryData.items);
        setProducts(productData.items);
        setPrebuilt(prebuiltData.items.slice(0, 4));
      })
      .catch((reason) => {
        if (alive) setError(reason.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  // Тихо обновляем витрину после изменений в админке и при возврате
  // в окно: скелетоны и уже загруженный экран не мигают.
  useAutoRefresh(() => {
    Promise.all([
      getCategories(),
      getProducts({ limit: 8, sort: 'price_asc' }),
      getPrebuilt(),
    ])
      .then(([categoryData, productData, prebuiltData]) => {
        setCategories(categoryData.items);
        setProducts(productData.items);
        setPrebuilt(prebuiltData.items.slice(0, 4));
      })
      .catch(() => {});
  });
  function handleAdded(product) {
    setNotice(`«${product.name}» добавлен в корзину`);
    setTimeout(() => setNotice(''), 2500);
  }

  return (
    <div className="container">
      {/* Hero в стиле демо-страницы: слева заголовок и кнопки,
          справа градиентная карточка с возможностями приложения. */}
      <section className="hero">
        <div className="hero-copy">
          <h1 className="h1">Помощник ПК-энтузиасту</h1>
          <p>
            Комплектующие, готовые сборки и подбор блока питания. Цены в белорусских
            рублях, характеристики — из каталога магазина.
          </p>
          <div className="hero-actions">
            <Link className="btn" to="/catalog">
              Перейти в каталог
            </Link>
            <Link className="btn btn-secondary" to="/prebuilt">
              Готовые сборки
            </Link>
          </div>
        </div>
        <aside className="hero-card" aria-label="Возможности приложения">
          <b>Что можно проверить</b>
          <ul>
            <li>каталог и фильтры;</li>
            <li>карточку товара и отзывы;</li>
            <li>корзину и пересчёт суммы;</li>
            <li>конфигуратор и калькулятор БП;</li>
            <li>диагностику и админ-панель.</li>
          </ul>
        </aside>
      </section>

      {notice && <div className="state">{notice}</div>}
      {error && (
        <div className="state error">
          Не удалось загрузить данные: {error}
          <br />
          <button
            className="btn"
            onClick={() => window.location.reload()}
            type="button"
          >
            Повторить
          </button>
        </div>
      )}

      {loading && (
        <div className="state" role="status">
          Загружаем данные магазина…
        </div>
      )}

      <section className="section">
        <div className="section-head">
          <h2 className="h2">Категории</h2>
          <span className="small faint">
            {categories.length ? `${categories.length} разделов` : ''}
          </span>
        </div>
        {loading ? (
          <div className="feature-grid" aria-label="Загрузка категорий">
            {Array.from({ length: 8 }, (_, index) => (
              <div className="skeleton feature-skeleton" key={index} />
            ))}
          </div>
        ) : (
          <div className="feature-grid">
            {categories.map((category) => (
              <Link
                className="feature"
                key={category.id}
                to={`/catalog/${category.id}`}
              >
                <div className="h3">{category.name}</div>
                <p>{category.description}</p>
                <div className="small faint">
                  {category.count}{' '}
                  {plural(category.count, 'товар', 'товара', 'товаров')}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="h2">Недорогие комплектующие</h2>
          <Link className="small" to="/catalog">
            Весь каталог →
          </Link>
        </div>
        {loading ? (
          <div className="product-grid">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} onAdded={handleAdded} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="section" id="prebuilt">
        <div className="section-head">
          <h2 className="h2">Готовые сборки</h2>
          <Link className="small" to="/prebuilt">
            Все сборки →
          </Link>
        </div>
        {loading ? (
          <div className="skeleton" />
        ) : (
          <div className="product-grid">
            {prebuilt.map((build) => (
              <article className="product-card" key={build.id}>
                <div className="photo">
                  <ImageWithStatus
                    alt={build.name}
                    loading="lazy"
                    src={build.imageUrl}
                  />
                </div>
                <div className="name">{build.name}</div>
                <div className="vendor">{build.task}</div>
                <div className="small muted" style={{ marginBottom: 10 }}>
                  {build.components
                    .slice(0, 3)
                    .map((component) => component.name)
                    .join(' · ')}
                </div>
                <div className="bottom">
                  <div className="price">{money(build.price)}</div>
                  <span className="small faint">{build.componentCount} деталей</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
