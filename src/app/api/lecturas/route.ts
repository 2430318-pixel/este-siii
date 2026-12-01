import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';

export async function GET() {
  try {
    const db = await getDb();
    const datos = await db.collection('lecturas_sensores').find().toArray();
    return NextResponse.json(datos);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'No se pudo leer lecturas_sensores' }, { status: 500 });
  }
}