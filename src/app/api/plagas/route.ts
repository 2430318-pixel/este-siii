import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';

export async function GET() {
  try {
    const db = await getDb();
    const datos = await db.collection('plagas_ia').find().toArray();
    return NextResponse.json(datos);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'No se pudo leer plagas_ia' }, { status: 500 });
  }
}