import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parcela = searchParams.get('parcela');
    const filtro = parcela ? { id_parcela: parcela } : {};

    const db = await getDb();
    const datos = await db
      .collection('comentarios')
      .find(filtro)
      .sort({ fecha: -1 })
      .toArray();
    return NextResponse.json(datos);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'No se pudo leer comentarios' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id_tecnico, id_parcela, texto, etiquetas } = body;

    if (!id_tecnico || !id_parcela || !texto) {
      return NextResponse.json(
        { error: 'Faltan id_tecnico, id_parcela o texto' },
        { status: 400 }
      );
    }

    const doc = {
      id_tecnico: String(id_tecnico),
      id_parcela: String(id_parcela),
      fecha: new Date(),
      texto: String(texto),
      etiquetas: Array.isArray(etiquetas) ? etiquetas : [],
    };

    const db = await getDb();
    const result = await db.collection('comentarios').insertOne(doc);
    return NextResponse.json({ ok: true, _id: result.insertedId }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'No se pudo guardar el comentario' }, { status: 500 });
  }
}