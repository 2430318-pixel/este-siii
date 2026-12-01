import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';

export async function GET() {
  try {
    const db = await getDb();
    const resumen = await db
      .collection('lecturas_sensores')
      .aggregate([
        { $match: { marcado_error: { $ne: true } } },
        { $unwind: '$mediciones' },
        {
          $group: {
            _id: { parcela: '$id_parcela', tipo: '$mediciones.tipo' },
            promedio: { $avg: '$mediciones.valor' },
            lecturas: { $sum: 1 },
          },
        },
        { $sort: { '_id.parcela': 1, '_id.tipo': 1 } },
      ])
      .toArray();
    return NextResponse.json(resumen);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'No se pudo calcular el resumen' }, { status: 500 });
  }
}