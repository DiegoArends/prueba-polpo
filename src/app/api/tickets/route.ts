import { NextResponse } from 'next/server'
import { prisma } from '../../../lib/prisma'

export async function GET() {
  try {
    const tickets = await prisma.ticket.findMany({
      where: {
        companyId: 'TechCorp'
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(tickets)
  } catch (error) {
    console.error('Error fetching tickets:', error)
    // Devuelve JSON para que el frontend no reciba HTML de error
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
