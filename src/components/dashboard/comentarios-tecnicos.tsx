"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, Paperclip, MapPin, Loader2 } from "lucide-react";

type Comentario = {
  _id: string;
  id_tecnico: string;
  id_parcela: string;
  fecha: string;
  texto: string;
  etiquetas?: string[];
  adjuntos?: { tipo: string; url: string }[];
  ubicacion?: { type: string; coordinates: number[] };
  revisado?: boolean;
};

const PARCELAS = ["PARCELA-01", "PARCELA-02", "PARCELA-03", "PARCELA-04"];
const TECNICOS = ["TEC-01", "TEC-02", "TEC-03"];

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

export default function ComentariosTecnicos() {
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [filtro, setFiltro] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tecnico, setTecnico] = useState(TECNICOS[0]);
  const [parcela, setParcela] = useState(PARCELAS[0]);
  const [texto, setTexto] = useState("");
  const [etiquetas, setEtiquetas] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const url = filtro ? `/api/comentarios?parcela=${filtro}` : "/api/comentarios";
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      setComentarios(await res.json());
      setError(null);
    } catch {
      setError("No se pudieron cargar los comentarios de MongoDB Atlas");
    } finally {
      setCargando(false);
    }
  }, [filtro]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setGuardando(true);
    try {
      const res = await fetch("/api/comentarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_tecnico: tecnico,
          id_parcela: parcela,
          texto,
          etiquetas: etiquetas.split(",").map((t) => t.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) throw new Error();
      setTexto("");
      setEtiquetas("");
      await cargar();
    } catch {
      setError("No se pudo guardar el comentario");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <ClipboardList className="h-5 w-5 text-primary" />
            Bitácora técnica de campo
          </CardTitle>
        </div>
        <CardDescription>
          Notas de los técnicos por parcela. 
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <form onSubmit={guardar} className="grid gap-2 md:grid-cols-4">
          <select
            value={tecnico}
            onChange={(e) => setTecnico(e.target.value)}
            className="rounded-md border bg-background p-2 text-sm"
          >
            {TECNICOS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            value={parcela}
            onChange={(e) => setParcela(e.target.value)}
            className="rounded-md border bg-background p-2 text-sm"
          >
            {PARCELAS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <input
            value={etiquetas}
            onChange={(e) => setEtiquetas(e.target.value)}
            placeholder="Etiquetas (separadas por coma)"
            className="rounded-md border bg-background p-2 text-sm md:col-span-2"
          />
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribe la nota técnica..."
            rows={2}
            className="rounded-md border bg-background p-2 text-sm md:col-span-4"
          />
          <Button type="submit" disabled={guardando} className="md:col-span-4">
            {guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Guardar
          </Button>
        </form>

        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">Filtrar por parcela:</label>
          <select
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="rounded-md border bg-background p-2 text-sm"
          >
            <option value="">Todas</option>
            {PARCELAS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>

        {error && <p className="rounded-md bg-red-100 p-3 text-sm text-red-700">{error}</p>}

        {cargando ? (
          <p className="text-sm text-muted-foreground">Cargando...</p>
        ) : (
          <ul className="divide-y">
            {comentarios.map((c) => (
              <li key={c._id} className="space-y-1 py-3 text-sm">
                <p>{c.texto}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {c.id_tecnico} · {c.id_parcela} · {fmt(c.fecha)}
                  </span>
                  {c.etiquetas?.map((e) => (
                    <Badge key={e} variant="secondary">
                      {e}
                    </Badge>
                  ))}
                  {c.adjuntos?.length ? (
                    <span className="flex items-center gap-1">
                      <Paperclip className="h-3 w-3" />
                      {c.adjuntos.length} adjunto(s)
                    </span>
                  ) : null}
                  {c.ubicacion ? (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      con ubicación
                    </span>
                  ) : null}
                  {c.revisado === false ? <Badge variant="outline">Pendiente de revisión</Badge> : null}
                </div>
              </li>
            ))}
            {comentarios.length === 0 && (
              <li className="py-3 text-sm text-muted-foreground">No hay comentarios para esta parcela.</li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}