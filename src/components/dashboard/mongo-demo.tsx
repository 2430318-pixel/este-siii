'use client';

import { useCallback, useEffect, useState, FormEvent } from 'react';

type Plaga = {
  _id: string;
  id_parcela: string;
  fecha_deteccion: string;
  resultado_ia: { plaga_detectada: string; confianza: number; severidad?: string };
  tecnico_confirmo?: boolean;
};

type Comentario = {
  _id: string;
  id_tecnico: string;
  id_parcela: string;
  fecha: string;
  texto: string;
  etiquetas?: string[];
  revisado?: boolean;
};

type Resumen = {
  _id: { parcela: string; tipo: string };
  promedio: number;
  lecturas: number;
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

export default function MongoDemo() {
  const [plagas, setPlagas] = useState<Plaga[]>([]);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [resumen, setResumen] = useState<Resumen[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [tecnico, setTecnico] = useState('TEC-01');
  const [parcela, setParcela] = useState('PARCELA-01');
  const [texto, setTexto] = useState('');
  const [etiquetas, setEtiquetas] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [p, c, r] = await Promise.all([
        fetch('/api/plagas').then((x) => x.json()),
        fetch('/api/comentarios').then((x) => x.json()),
        fetch('/api/lecturas/resumen').then((x) => x.json()),
      ]);
      setPlagas(
        [...p].sort(
          (a: Plaga, b: Plaga) =>
            new Date(b.fecha_deteccion).getTime() - new Date(a.fecha_deteccion).getTime()
        )
      );
      setComentarios(c);
      setResumen(r);
      setError(null);
    } catch {
      setError('No se pudieron cargar los datos de MongoDB Atlas');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setGuardando(true);
    try {
      const res = await fetch('/api/comentarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_tecnico: tecnico,
          id_parcela: parcela,
          texto,
          etiquetas: etiquetas
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      if (!res.ok) throw new Error();
      setTexto('');
      setEtiquetas('');
      await cargar();
    } catch {
      setError('No se pudo guardar el comentario');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-green-700">Datos en MongoDB Atlas</h1>
        <p className="text-sm text-gray-500">
          Base no relacional: agrotech_ARCE (lecturas_sensores, plagas_ia, comentarios)
        </p>
      </div>

      {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {/* Agregación */}
      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-1 font-semibold text-green-700">Promedios por parcela</h2>
        <p className="mb-3 text-xs text-gray-500">
          Fuente: lecturas_sensores · agregación con $unwind y $group (sin lecturas marcadas como error)
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-500">
                <th className="py-1">Parcela</th>
                <th>Medición</th>
                <th>Promedio</th>
                <th>Lecturas</th>
              </tr>
            </thead>
            <tbody>
              {resumen.map((r) => (
                <tr key={`${r._id.parcela}-${r._id.tipo}`} className="border-b last:border-0">
                  <td className="py-1">{r._id.parcela}</td>
                  <td className="capitalize">{r._id.tipo}</td>
                  <td>{r.promedio.toFixed(1)}</td>
                  <td>{r.lecturas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Plagas */}
      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-1 font-semibold text-green-700">Plagas detectadas por la IA</h2>
        <p className="mb-3 text-xs text-gray-500">Fuente: plagas_ia</p>
        <ul className="divide-y">
          {plagas.map((p) => (
            <li key={p._id} className="flex items-center justify-between py-2 text-sm">
              <div>
                <p className="font-medium capitalize">{p.resultado_ia.plaga_detectada}</p>
                <p className="text-xs text-gray-500">
                  {p.id_parcela} · {fmt(p.fecha_deteccion)} · confianza{' '}
                  {Math.round(p.resultado_ia.confianza * 100)}%
                </p>
              </div>
              <div className="flex gap-2">
                {p.resultado_ia.severidad && (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">
                    {p.resultado_ia.severidad}
                  </span>
                )}
                {p.tecnico_confirmo && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                    confirmada
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Comentarios */}
      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-1 font-semibold text-green-700">Comentarios técnicos</h2>
        <p className="mb-3 text-xs text-gray-500">Fuente: comentarios · puedes insertar uno nuevo</p>

        <form onSubmit={guardar} className="mb-4 grid gap-2 md:grid-cols-4">
          <select
            value={tecnico}
            onChange={(e) => setTecnico(e.target.value)}
            className="rounded border p-2 text-sm"
          >
            <option>TEC-01</option>
            <option>TEC-02</option>
            <option>TEC-03</option>
          </select>
          <select
            value={parcela}
            onChange={(e) => setParcela(e.target.value)}
            className="rounded border p-2 text-sm"
          >
            <option>PARCELA-01</option>
            <option>PARCELA-02</option>
            <option>PARCELA-03</option>
            <option>PARCELA-04</option>
          </select>
          <input
            value={etiquetas}
            onChange={(e) => setEtiquetas(e.target.value)}
            placeholder="etiquetas (separadas por coma)"
            className="rounded border p-2 text-sm md:col-span-2"
          />
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribe el comentario técnico..."
            className="rounded border p-2 text-sm md:col-span-4"
            rows={2}
          />
          <button
            type="submit"
            disabled={guardando}
            className="rounded bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 md:col-span-4"
          >
            {guardando ? 'Guardando...' : 'Guardar'}
          </button>
        </form>

        <ul className="divide-y">
          {comentarios.map((c) => (
            <li key={c._id} className="py-2 text-sm">
              <p>{c.texto}</p>
              <p className="mt-1 text-xs text-gray-500">
                {c.id_tecnico} · {c.id_parcela} · {fmt(c.fecha)}
                {c.etiquetas?.length ? ` · ${c.etiquetas.join(', ')}` : ''}
                {c.revisado === false ? ' · pendiente de revisión' : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}