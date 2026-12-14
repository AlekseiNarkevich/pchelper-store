import React, { useEffect, useMemo, useState } from 'react';

import { getProducts, money } from '../api.js';
import { addToCart } from '../cart.js';

/**
 * Калькулятор мощности блока питания.
 *
 * Упрощённая оценка из курсовой: складываем TDP процессора и видеокарты
 * и добавляем запас 25 %. Значение TDP берём из характеристик товара.
 */
function specNumber(product, labels, fallback = 0) {
  const spec = product.specs?.find((item) => labels.includes(item.label));
  if (!spec) return fallback;
  const value = parseInt(String(spec.value).replace(/[^\d]/g, ''), 10);
  return Number.isFinite(value) ? value : fallback;
}

export default function Psu() {
  const [cpus, setCpus] = useState([]);
  const [gpus, setGpus] = useState([]);
  const [psus, setPsus] = useState([]);
  const [cpuId, setCpuId] = useState('');
  const [gpuId, setGpuId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([
      getProducts({ category: 'cpu', limit: 100, sort: 'price_asc' }),
      getProducts({ category: 'gpu', limit: 100, sort: 'price_asc' }),
      getProducts({ category: 'psu', limit: 100, sort: 'price_asc' }),
    ])
      .then(([cpuData, gpuData, psuData]) => {
        if (!alive) return;
        setCpus(cpuData.items || []);
        setGpus(gpuData.items || []);
        setPsus(psuData.items || []);
        setCpuId(cpuData.items?.[0]?.id || '');
        setGpuId(gpuData.items?.[0]?.id || '');
      })
      .catch((reason) => {
        if (alive) setError(reason.message);
      });
    return () => {
      alive = false;
    };
  }, []);

  const cpu = cpus.find((item) => item.id === cpuId) || null;
  const gpu = gpus.find((item) => item.id === gpuId) || null;
  const cpuTdp = cpu ? specNumber(cpu, ['TDP'], 65) : 0;
  const gpuTdp = gpu ? specNumber(gpu, ['TDP'], 150) : 0;
  const recommended = cpu && gpu ? Math.ceil((cpuTdp + gpuTdp) * 1.25) : 0;

  const suitable = useMemo(
    () =>
      psus
        .filter((item) => specNumber(item, ['Мощность', 'Вт'], 0) >= recommended)
        .sort((a, b) => a.price - b.price),
    [psus, recommended],
  );

  return (
    <div className="container" style={{ padding: '24px 0 48px' }}>
      <h1>Калькулятор мощности БП</h1>
      <p className="muted" style={{ margin: '6px 0 18px' }}>
        Упрощённая оценка: (TDP процессора + TDP видеокарты) × 1,25.
      </p>

      {error && <div className="state error">{error}</div>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
        }}
      >
        <label style={{ display: 'grid', gap: 6, fontWeight: 600 }}>
          Процессор
          <select value={cpuId} onChange={(event) => setCpuId(event.target.value)}>
            {cpus.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {money(item.price)}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 6, fontWeight: 600 }}>
          Видеокарта
          <select value={gpuId} onChange={(event) => setGpuId(event.target.value)}>
            {gpus.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {money(item.price)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {cpu && gpu && (
        <section
          style={{
            marginTop: 20,
            padding: 16,
            border: '1px solid var(--border)',
            borderRadius: 14,
          }}
        >
          <div className="muted small">Рекомендуемая мощность</div>
          <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--primary)' }}>
            {recommended} Вт
          </div>
          <p className="muted small">
            {cpu.name} ({cpuTdp} Вт) + {gpu.name} ({gpuTdp} Вт), запас 25 %.
          </p>

          <h2 style={{ fontSize: 18, marginTop: 14 }}>Подходящие блоки питания</h2>
          {suitable.length ? (
            <div style={{ display: 'grid', gap: 8 }}>
              {suitable.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                  }}
                >
                  <span>
                    {item.name} — {specNumber(item, ['Мощность', 'Вт'], 0)} Вт
                  </span>
                  <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <b>{money(item.price)}</b>
                    <button
                      className="btn btn-sm"
                      onClick={() => addToCart(item)}
                      type="button"
                    >
                      В корзину
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="state">Подходящих блоков питания нет.</div>
          )}
        </section>
      )}
    </div>
  );
}
