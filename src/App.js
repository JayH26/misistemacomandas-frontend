import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'https://misistemacomandas-backend.onrender.com';
const theme = {
  primary: '#1a1a2e',
  secondary: '#16213e',
  accent: '#e94560',
  accentGreen: '#0f9b58',
  accentBlue: '#00b4d8',
  card: '#0f3460',
  text: '#eaeaea',
  textMuted: '#a0a0b0',
  white: '#ffffff',
};

function App() {
  const [pantalla, setPantalla] = useState('mesas');
  const [comandas, setComandas] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [comandaActiva, setComandaActiva] = useState(null);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    cargarProductos();
    cargarCategorias();
    cargarOrdenes();
  }, []);

  const cargarProductos = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/productos`);
      setProductos(res.data);
    } catch (err) {
      console.error('❌ Error:', err.message);
    }
  };

  const cargarCategorias = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/categorias`);
      setCategorias(res.data);
    } catch (err) {
      console.error('❌ Error:', err.message);
    }
  };

  const cargarOrdenes = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/ordenes`);
      const ordenes = res.data || [];
      setComandas(ordenes.filter(o => o.estado !== 'pagado'));
      setHistorial(ordenes.filter(o => o.estado === 'pagado'));
    } catch (err) {
      console.error('❌ Error:', err.message);
    }
  };

  const crearComanda = (mesa) => {
    const nueva = { id: 'C-' + Date.now(), mesa: mesa || 'Mesa 1', lineas: [], pagos: [] };
    setComandas([...comandas, nueva]);
    setComandaActiva(nueva);
    setPantalla('comanda');
  };

  const abrirComanda = (id) => {
    const c = comandas.find(x => x.id === id);
    setComandaActiva(c);
    setPantalla('comanda');
  };

  const actualizarComanda = (comanda) => {
    setComandas(comandas.map(c => c.id === comanda.id ? comanda : c));
    setComandaActiva(comanda);
  };

  const registrarPago = async (pago) => {
    try {
      const res = await axios.post(`${API_BASE}/api/ordenes`, {
        items: comandaActiva.lineas,
        total: calcularTotal(comandaActiva),
        mesa: comandaActiva.mesa,
        cliente: ''
      });
      const ordenId = res.data.orden.id;
      await axios.post(`${API_BASE}/api/pagos/procesar`, {
        ordenId,
        monto: calcularTotal(comandaActiva),
        metodo: pago.metodo,
        propina: pago.propina,
        mesero: pago.mesero,
        folio: pago.folio
      });
      const actualizado = { ...comandaActiva, pagos: [pago], estado: 'pagado' };
      setComandas(comandas.filter(c => c.id !== comandaActiva.id));
      setHistorial([actualizado, ...historial]);
      setComandaActiva(null);
      setPantalla('mesas');
    } catch (err) {
      alert('Error al registrar pago: ' + err.message);
    }
  };

  if (pantalla === 'mesas') return <PantallaMesas comandas={comandas} onNueva={crearComanda} onAbrir={abrirComanda} onVerHistorial={() => setPantalla('historial')} />;
  if (pantalla === 'comanda' && comandaActiva) return <PantallaComanda comanda={comandaActiva} productos={productos} categorias={categorias} onBack={() => setPantalla('mesas')} onUpdate={actualizarComanda} onIrResumen={() => setPantalla('resumen')} />;
  if (pantalla === 'resumen' && comandaActiva) return <PantallaResumen comanda={comandaActiva} onBack={() => setPantalla('comanda')} onIrPago={() => setPantalla('pago')} />;
  if (pantalla === 'pago' && comandaActiva) return <PantallaPago comanda={comandaActiva} onBack={() => setPantalla('resumen')} onConfirmar={registrarPago} />;
  if (pantalla === 'historial') return <PantallaHistorial historial={historial} onBack={() => setPantalla('mesas')} />;
  return <div>Cargando...</div>;
}

function PantallaMesas({ comandas, onNueva, onAbrir, onVerHistorial }) {
  const [mesa, setMesa] = useState('');
  const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  const fecha = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.primary, color: theme.text, fontFamily: "'Segoe UI', sans-serif" }}>
      {/* HEADER */}
      <div style={{ background: `linear-gradient(135deg, ${theme.secondary}, ${theme.card})`, padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
        <div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: theme.white }}>🍽️ MiSistemaComandas</div>
          <div style={{ fontSize: '13px', color: theme.textMuted, textTransform: 'capitalize' }}>{fecha}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: theme.accentBlue }}>{hora}</div>
          <button onClick={onVerHistorial} style={{ marginTop: '4px', background: 'transparent', border: `1px solid ${theme.textMuted}`, color: theme.textMuted, padding: '4px 12px', borderRadius: '20px', cursor: 'pointer', fontSize: '12px' }}>
            📋 Historial
          </button>
        </div>
      </div>

      <div style={{ padding: '20px 24px' }}>
        {/* NUEVA COMANDA */}
        <div style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '16px', padding: '20px', marginBottom: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
          <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px', color: theme.white }}>➕ Nueva Comanda</div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              value={mesa}
              onChange={e => setMesa(e.target.value)}
              placeholder="Ej: Mesa 5, Barra 1..."
              style={{ flex: 1, padding: '12px 16px', borderRadius: '10px', border: 'none', background: 'rgba(255,255,255,0.1)', color: theme.white, fontSize: '15px', outline: 'none' }}
            />
            <button
              onClick={() => onNueva(mesa || 'Mesa 1')}
              style={{ padding: '12px 20px', borderRadius: '10px', border: 'none', background: theme.accentGreen, color: theme.white, fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}
            >
              Abrir
            </button>
          </div>
        </div>

        {/* COMANDAS ABIERTAS */}
        <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px', color: theme.textMuted }}>
          🟢 COMANDAS ABIERTAS ({comandas.length})
        </div>

        {comandas.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: theme.textMuted }}>
            <div style={{ fontSize: '48px' }}>🍽️</div>
            <div style={{ marginTop: '12px' }}>No hay comandas abiertas</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' }}>
            {comandas.map(c => (
              <div
                key={c.id}
                onClick={() => onAbrir(c.id)}
                style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '14px', padding: '16px', cursor: 'pointer', boxShadow: '0 4px 16px rgba(0,0,0,0.3)', border: `1px solid rgba(255,255,255,0.1)`, transition: 'transform 0.1s' }}
              >
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>🪑</div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', color: theme.white }}>{c.mesa}</div>
                <div style={{ fontSize: '12px', color: theme.textMuted, marginTop: '4px' }}>${(c.total || 0).toFixed(2)}</div>
                <div style={{ marginTop: '10px', background: theme.accentBlue, color: theme.white, textAlign: 'center', padding: '6px', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold' }}>
                  Abrir →
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PantallaComanda({ comanda, productos, categorias, onBack, onUpdate, onIrResumen }) {
  const [filtro, setFiltro] = useState('');
  const [cat, setCat] = useState('Todos');

  const filtrados = productos.filter(p => {
    const pasaTexto = filtro === '' || p.nombre.toLowerCase().includes(filtro.toLowerCase());
    const pasaCat = cat === 'Todos' || p.categoria === cat;
    return pasaTexto && pasaCat;
  });

  const addProducto = (p) => {
    const existe = comanda.lineas.find(l => l.producto.id === p.id);
    const nuevas = existe
      ? comanda.lineas.map(l => l.producto.id === p.id ? { ...l, cantidad: l.cantidad + 1 } : l)
      : [...comanda.lineas, { producto: p, cantidad: 1 }];
    onUpdate({ ...comanda, lineas: nuevas });
  };

  const updateCantidad = (id, qty) => {
    const nuevas = comanda.lineas.map(l => l.producto.id === id ? { ...l, cantidad: Math.max(0, qty) } : l).filter(l => l.cantidad > 0);
    onUpdate({ ...comanda, lineas: nuevas });
  };

  const total = calcularTotal(comanda);
  const items = comanda.lineas.reduce((s, l) => s + l.cantidad, 0);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.primary, color: theme.text, fontFamily: "'Segoe UI', sans-serif", display: 'flex', flexDirection: 'column' }}>
      {/* HEADER */}
      <div style={{ background: `linear-gradient(135deg, ${theme.secondary}, ${theme.card})`, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
        <button onClick={onBack} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: theme.white, width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px' }}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 'bold', fontSize: '18px' }}>🪑 {comanda.mesa}</div>
          <div style={{ fontSize: '12px', color: theme.textMuted }}>{items} productos</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: theme.accentGreen }}>${total.toFixed(2)}</div>
        </div>
      </div>

      {/* CATEGORÍAS */}
      <div style={{ padding: '12px 16px', display: 'flex', gap: '8px', overflowX: 'auto' }}>
        {['Todos', ...categorias.map(c => c.nombre)].map(c => (
          <button key={c} onClick={() => setCat(c)} style={{ padding: '8px 16px', borderRadius: '20px', border: 'none', background: cat === c ? theme.accent : 'rgba(255,255,255,0.1)', color: theme.white, fontWeight: cat === c ? 'bold' : 'normal', cursor: 'pointer', whiteSpace: 'nowrap', fontSize: '13px' }}>
            {c}
          </button>
        ))}
      </div>

      {/* BUSCADOR */}
      <div style={{ padding: '0 16px 12px' }}>
        <input
          value={filtro}
          onChange={e => setFiltro(e.target.value)}
          placeholder="🔍 Buscar producto..."
          style={{ width: '100%', padding: '10px 16px', borderRadius: '10px', border: 'none', background: 'rgba(255,255,255,0.1)', color: theme.white, fontSize: '14px', outline: 'none', boxSizing: 'border-box' }}
        />
      </div>

      {/* PRODUCTOS */}
      <div style={{ padding: '0 16px', flex: 1, overflowY: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px', marginBottom: '16px' }}>
          {filtrados.map(p => {
            const enCarrito = comanda.lineas.find(l => l.producto.id === p.id);
            return (
              <div key={p.id} onClick={() => addProducto(p)} style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '12px', padding: '14px', cursor: 'pointer', border: enCarrito ? `2px solid ${theme.accentGreen}` : '2px solid transparent', position: 'relative' }}>
                {enCarrito && <div style={{ position: 'absolute', top: '8px', right: '8px', background: theme.accentGreen, color: theme.white, borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold' }}>{enCarrito.cantidad}</div>}
                <div style={{ fontSize: '24px', marginBottom: '6px' }}>🍽️</div>
                <div style={{ fontWeight: 'bold', fontSize: '13px', color: theme.white }}>{p.nombre}</div>
                <div style={{ color: theme.accentGreen, fontWeight: 'bold', marginTop: '4px' }}>${p.precio.toFixed(2)}</div>
              </div>
            );
          })}
        </div>

        {/* CARRITO */}
        {comanda.lineas.length > 0 && (
          <div>
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: theme.textMuted, marginBottom: '8px' }}>🛒 COMANDA ACTUAL</div>
            {comanda.lineas.map(l => (
              <div key={l.producto.id} style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '10px', padding: '12px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{l.producto.nombre}</div>
                  <div style={{ color: theme.accentGreen, fontSize: '13px' }}>${(l.producto.precio * l.cantidad).toFixed(2)}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button onClick={() => updateCantidad(l.producto.id, l.cantidad - 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', border: 'none', background: theme.accent, color: theme.white, cursor: 'pointer', fontWeight: 'bold' }}>−</button>
                  <span style={{ fontWeight: 'bold', minWidth: '20px', textAlign: 'center' }}>{l.cantidad}</span>
                  <button onClick={() => updateCantidad(l.producto.id, l.cantidad + 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', border: 'none', background: theme.accentGreen, color: theme.white, cursor: 'pointer', fontWeight: 'bold' }}>+</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div style={{ padding: '16px', background: theme.secondary, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <button
          onClick={onIrResumen}
          disabled={comanda.lineas.length === 0}
          style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: comanda.lineas.length === 0 ? 'rgba(255,255,255,0.1)' : `linear-gradient(135deg, ${theme.accentGreen}, #0d7a46)`, color: theme.white, fontWeight: 'bold', fontSize: '16px', cursor: comanda.lineas.length === 0 ? 'not-allowed' : 'pointer' }}
        >
          Ver Resumen • ${total.toFixed(2)}
        </button>
      </div>
    </div>
  );
}

function PantallaResumen({ comanda, onBack, onIrPago }) {
  const total = calcularTotal(comanda);
  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.primary, color: theme.text, fontFamily: "'Segoe UI', sans-serif", display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: `linear-gradient(135deg, ${theme.secondary}, ${theme.card})`, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
        <button onClick={onBack} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: theme.white, width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px' }}>←</button>
        <div style={{ fontWeight: 'bold', fontSize: '18px' }}>📋 Resumen — {comanda.mesa}</div>
      </div>

      <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
        {comanda.lineas.map(l => (
          <div key={l.producto.id} style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '10px', padding: '14px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 'bold' }}>{l.producto.nombre}</div>
              <div style={{ fontSize: '13px', color: theme.textMuted }}>x{l.cantidad} × ${l.producto.precio.toFixed(2)}</div>
            </div>
            <div style={{ fontWeight: 'bold', color: theme.accentGreen, fontSize: '16px' }}>${(l.producto.precio * l.cantidad).toFixed(2)}</div>
          </div>
        ))}

        <div style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '12px', padding: '20px', marginTop: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '14px', color: theme.textMuted }}>TOTAL A PAGAR</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold', color: theme.accentGreen, marginTop: '4px' }}>${total.toFixed(2)}</div>
        </div>
      </div>

      <div style={{ padding: '16px', background: theme.secondary }}>
        <button onClick={onIrPago} style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: `linear-gradient(135deg, ${theme.accent}, #c73652)`, color: theme.white, fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}>
          💳 Proceder al Pago
        </button>
      </div>
    </div>
  );
}

function PantallaPago({ comanda, onBack, onConfirmar }) {
  const [mesero, setMesero] = useState('');
  const [folio, setFolio] = useState('TCK-' + Date.now().toString().slice(-6));
  const [metodo, setMetodo] = useState('EFECTIVO');
  const [tipPercent, setTipPercent] = useState(0);

  const saldo = calcularTotal(comanda);
  const propina = saldo * tipPercent;
  const totalACobrar = saldo + propina;
  const puedeConfirmar = mesero.trim() !== '' && saldo > 0;

  const confirmar = () => {
    onConfirmar({ folio: folio.trim(), mesero: mesero.trim(), metodo, propina, montoPagado: saldo, fechaPago: new Date().toISOString() });
  };

  const pagarConMP = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/mp/crear-preferencia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: comanda.lineas.map(l => ({ nombre: l.producto.nombre, cantidad: l.cantidad, precio: l.producto.precio })),
          mesa: comanda.mesa,
          ordenId: comanda.id
        })
      });
      const data = await res.json();
      if (data.success) window.open(data.init_point, '_blank');
      else alert('Error: ' + data.error);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.primary, color: theme.text, fontFamily: "'Segoe UI', sans-serif", display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: `linear-gradient(135deg, ${theme.secondary}, ${theme.card})`, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
        <button onClick={onBack} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: theme.white, width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px' }}>←</button>
        <div style={{ fontWeight: 'bold', fontSize: '18px' }}>💳 Pago — {comanda.mesa}</div>
      </div>

      <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
        <div style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '16px', padding: '20px', marginBottom: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: '13px', color: theme.textMuted }}>TOTAL</div>
          <div style={{ fontSize: '40px', fontWeight: 'bold', color: theme.accentGreen }}>${totalACobrar.toFixed(2)}</div>
          {propina > 0 && <div style={{ fontSize: '13px', color: theme.textMuted }}>Incluye propina ${propina.toFixed(2)}</div>}
        </div>

        <input value={mesero} onChange={e => setMesero(e.target.value)} placeholder="👤 Nombre del mesero" style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: 'none', background: 'rgba(255,255,255,0.1)', color: theme.white, fontSize: '15px', outline: 'none', boxSizing: 'border-box', marginBottom: '12px' }} />

        <input value={folio} onChange={e => setFolio(e.target.value)} placeholder="🎫 Folio" style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: 'none', background: 'rgba(255,255,255,0.1)', color: theme.white, fontSize: '15px', outline: 'none', boxSizing: 'border-box', marginBottom: '16px' }} />

        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '13px', color: theme.textMuted, marginBottom: '8px' }}>PROPINA</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {[0, 0.10, 0.15, 0.20].map(pct => (
              <button key={pct} onClick={() => setTipPercent(pct)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: tipPercent === pct ? theme.accent : 'rgba(255,255,255,0.1)', color: theme.white, fontWeight: tipPercent === pct ? 'bold' : 'normal', cursor: 'pointer', fontSize: '14px' }}>
                {pct === 0 ? 'Sin' : `${(pct * 100).toFixed(0)}%`}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '13px', color: theme.textMuted, marginBottom: '8px' }}>MÉTODO DE PAGO</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {['EFECTIVO', 'TARJETA', 'QR'].map(m => (
              <button key={m} onClick={() => setMetodo(m)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: metodo === m ? theme.accentBlue : 'rgba(255,255,255,0.1)', color: theme.white, fontWeight: metodo === m ? 'bold' : 'normal', cursor: 'pointer', fontSize: '13px' }}>
                {m === 'EFECTIVO' ? '💵' : m === 'TARJETA' ? '💳' : '📱'} {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: '16px', background: theme.secondary, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button onClick={pagarConMP} disabled={!puedeConfirmar} style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: puedeConfirmar ? `linear-gradient(135deg, #00b4d8, #0096c7)` : 'rgba(255,255,255,0.1)', color: theme.white, fontWeight: 'bold', fontSize: '16px', cursor: puedeConfirmar ? 'pointer' : 'not-allowed' }}>
          🏦 Pagar con Mercado Pago
        </button>
        <button onClick={confirmar} disabled={!puedeConfirmar} style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: puedeConfirmar ? `linear-gradient(135deg, ${theme.accentGreen}, #0d7a46)` : 'rgba(255,255,255,0.1)', color: theme.white, fontWeight: 'bold', fontSize: '16px', cursor: puedeConfirmar ? 'pointer' : 'not-allowed' }}>
          💵 Cobrado en Efectivo/QR
        </button>
      </div>
    </div>
  );
}

function PantallaHistorial({ historial, onBack }) {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.primary, color: theme.text, fontFamily: "'Segoe UI', sans-serif" }}>
      <div style={{ background: `linear-gradient(135deg, ${theme.secondary}, ${theme.card})`, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
        <button onClick={onBack} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: theme.white, width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px' }}>←</button>
        <div style={{ fontWeight: 'bold', fontSize: '18px' }}>📋 Historial</div>
      </div>
      <div style={{ padding: '20px' }}>
        {historial.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: theme.textMuted }}>
            <div style={{ fontSize: '48px' }}>📭</div>
            <div style={{ marginTop: '12px' }}>No hay comandas pagadas</div>
          </div>
        ) : (
          historial.map(c => {
            const ultimoPago = c.pagos ? c.pagos[c.pagos.length - 1] : null;
            return (
              <div key={c.id} style={{ background: `linear-gradient(135deg, ${theme.card}, ${theme.secondary})`, borderRadius: '12px', padding: '16px', marginBottom: '10px', borderLeft: `4px solid ${theme.accentGreen}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '16px' }}>✅ {c.mesa}</div>
                  <div style={{ fontWeight: 'bold', color: theme.accentGreen, fontSize: '18px' }}>${(c.total || 0).toFixed(2)}</div>
                </div>
                <div style={{ fontSize: '13px', color: theme.textMuted, marginTop: '6px' }}>
                  👤 {ultimoPago?.mesero || '-'} • 🎫 {ultimoPago?.folio || '-'}
                </div>
                <div style={{ fontSize: '12px', color: theme.textMuted, marginTop: '2px' }}>{c.fecha || '-'}</div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function calcularTotal(comanda) {
  return comanda.lineas.reduce((sum, l) => sum + (l.producto.precio * l.cantidad), 0);
}

export default App;