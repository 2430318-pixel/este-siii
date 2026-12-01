import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';

export async function GET() {
  try {
    const db = await getDb();
    const datos = await db.collection('comentarios').find().toArray();
    return NextResponse.json(datos);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'No se pudo leer comentarios' }, { status: 500 });
  }
}