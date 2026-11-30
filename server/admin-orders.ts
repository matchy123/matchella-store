import 'server-only';
// Admin: see orders and move them through Paid → Shipped → Delivered (or Cancelled).
import type { OrderStatus } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';

const NEXT: Record<OrderStatus, OrderStatus[]> = {
    AWAITING_PAYMENT: ['CANCELLED'],
    PAID: ['SHIPPED', 'CANCELLED'],
    SHIPPED: ['DELIVERED', 'CANCELLED'],
    DELIVERED: [],
    CANCELLED: [],
};

export async function listAdminOrders(status?: string) {
    const valid = status && status in NEXT ? (status as OrderStatus) : undefined;
    const rows = await prisma.order.findMany({
        where: valid ? { status: valid } : undefined,
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: { items: { select: { quantity: true } } },
    });
    return rows.map((o) => ({
        reference: o.reference,
        name: `${o.firstName} ${o.lastName}`,
        phone: o.phone,
        county: o.county,
        total: o.total,
        status: o.status,
        paymentStatus: o.paymentStatus,
        itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
        createdAt: o.createdAt.toISOString(),
    }));
}

export async function getAdminOrder(reference: string) {
    const o = await prisma.order.findUnique({ where: { reference }, include: { items: true, payments: { orderBy: { createdAt: 'desc' } } } });
    if (!o) throw new StoreError('Order not found', 404);
    return {
        ...o,
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
        payments: o.payments.map((p) => ({ ...p, rawCallback: undefined, createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString() })),
        nextStatuses: NEXT[o.status],
    };
}

export async function setOrderStatus(reference: string, status: OrderStatus) {
    const order = await prisma.order.findUnique({ where: { reference }, include: { items: true } });
    if (!order) throw new StoreError('Order not found', 404);
    if (!NEXT[order.status].includes(status)) throw new StoreError(`An order that is ${order.status.toLowerCase()} can't be marked ${status.toLowerCase()}`);

    await prisma.$transaction(async (tx) => {
        // Cancelling a paid order that hasn't shipped puts the items back in stock
        if (status === 'CANCELLED' && order.status === 'PAID') {
            for (const item of order.items) {
                if (item.variantId) await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
            }
        }
        await tx.order.update({ where: { reference }, data: { status } });
    });
    return getAdminOrder(reference);
}

export async function adminStats() {
    const [toShip, awaiting, products, hidden, lowStock] = await Promise.all([
        prisma.order.count({ where: { status: 'PAID' } }),
        prisma.order.count({ where: { status: 'AWAITING_PAYMENT' } }),
        prisma.product.count({ where: { active: true } }),
        prisma.product.count({ where: { active: false } }),
        prisma.productVariant.findMany({
            where: { stock: { lte: 2 }, product: { active: true } },
            orderBy: [{ stock: 'asc' }],
            take: 12,
            include: { product: { select: { id: true, name: true } }, colour: { select: { name: true } } },
        }),
    ]);
    return {
        toShip,
        awaiting,
        products,
        hidden,
        lowStock: lowStock.map((v) => ({ productId: v.product.id, product: v.product.name, colour: v.colour.name, size: v.size, stock: v.stock })),
    };
}
