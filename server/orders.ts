import 'server-only';
// Orders: created from the bag at checkout, read on the account pages.
import { Prisma } from '@prisma/client';
import type { Order as OrderRow, OrderItem, OrderStatus, PaymentStatus } from '@prisma/client';
import { prisma } from '@/server/db';
import { deliveryFeeFor } from '@/lib/delivery';
import { KENYAN_COUNTIES } from '@/constants/states';
import { StoreError } from './errors';

const STATUS_LABEL: Record<OrderStatus, string> = {
    AWAITING_PAYMENT: 'Awaiting payment',
    PAID: 'Processing',
    SHIPPED: 'Shipped',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
};
const PAYMENT_LABEL: Record<PaymentStatus, string> = { PENDING: 'Pending', PAID: 'Paid', FAILED: 'Failed' };

// Shape the account pages already use
function toOrderDTO(o: OrderRow & { items: OrderItem[] }) {
    return {
        _id: o.reference,
        paymentReference: o.reference,
        user: o.customerId ?? 'guest',
        items: o.items.map((i) => ({
            product: { name: i.productName, slug: i.productSlug, images: i.imageUrl ? [i.imageUrl] : [] },
            quantity: i.quantity,
            color: i.colour,
            size: i.size,
            subtotal: i.unitPrice * i.quantity,
        })),
        shippingAddress: {
            firstName: o.firstName,
            lastName: o.lastName,
            phoneNumber: o.phone,
            address: o.address,
            city: o.town,
            state: o.county,
            country: 'Kenya',
        },
        totalAmount: o.total,
        paymentStatus: PAYMENT_LABEL[o.paymentStatus],
        orderStatus: STATUS_LABEL[o.status],
        paymentId: { paymentMethod: 'M-Pesa' },
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
    } as unknown as Order;
}

export type ShippingInput = {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    address: string;
    city: string;
    state: string; // county
};

function validateShipping(s: Partial<ShippingInput> | undefined): ShippingInput {
    const fields: (keyof ShippingInput)[] = ['firstName', 'lastName', 'phoneNumber', 'address', 'city', 'state'];
    for (const f of fields) {
        if (!s?.[f] || typeof s[f] !== 'string' || !s[f]!.trim()) throw new StoreError('Please complete your delivery details');
    }
    if (!KENYAN_COUNTIES.includes(s!.state!)) throw new StoreError('Please choose a valid county');
    return s as ShippingInput;
}

const newReference = () => `MC-${Math.floor(100000 + Math.random() * 900000)}`;

/**
 * DEMO checkout: turns the bag into a PAID order and reduces stock, all in one transaction.
 * TODO (M-Pesa step): create the order as AWAITING_PAYMENT here, and only mark it PAID and
 * reduce stock when Safaricom's callback confirms the payment.
 */
// ownerKey = whose bag to turn into the order; customer = the signed-in account, if any
export async function placeOrder(ownerKey: string, shippingInput: Partial<ShippingInput> | undefined, customer?: { id: string; email: string } | null) {
    const shipping = validateShipping(shippingInput);

    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            const order = await prisma.$transaction(async (tx) => {
                const cart = await tx.cart.findUnique({
                    where: { ownerKey },
                    include: {
                        items: {
                            include: { variant: { include: { product: true, colour: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } } } },
                        },
                    },
                });
                if (!cart || cart.items.length === 0) throw new StoreError('Your bag is empty');

                // Reduce stock only if enough is left (protects against two people buying the last one)
                for (const item of cart.items) {
                    const updated = await tx.productVariant.updateMany({
                        where: { id: item.variantId, stock: { gte: item.quantity } },
                        data: { stock: { decrement: item.quantity } },
                    });
                    if (updated.count === 0) {
                        throw new StoreError(
                            `Sorry, ${item.variant.product.name} (${item.variant.colour.name}, size ${item.variant.size}) just sold out. Please update your bag.`,
                            409
                        );
                    }
                }

                const subtotal = cart.items.reduce((sum, i) => sum + i.variant.product.price * i.quantity, 0);
                const deliveryFee = deliveryFeeFor(shipping.state, subtotal);

                const created = await tx.order.create({
                    data: {
                        reference: newReference(),
                        ownerKey,
                        customerId: customer?.id,
                        email: customer?.email,
                        status: 'PAID',
                        paymentStatus: 'PAID',
                        firstName: shipping.firstName.trim(),
                        lastName: shipping.lastName.trim(),
                        phone: shipping.phoneNumber.trim(),
                        address: shipping.address.trim(),
                        town: shipping.city.trim(),
                        county: shipping.state,
                        subtotal,
                        deliveryFee,
                        total: subtotal + deliveryFee,
                        items: {
                            create: cart.items.map((i) => ({
                                variantId: i.variantId,
                                productName: i.variant.product.name,
                                productSlug: i.variant.product.slug,
                                colour: i.variant.colour.name,
                                size: i.variant.size,
                                unitPrice: i.variant.product.price,
                                quantity: i.quantity,
                                imageUrl: i.variant.colour.images[0]?.url,
                            })),
                        },
                    },
                    include: { items: true },
                });

                await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
                return created;
            });
            return toOrderDTO(order);
        } catch (err) {
            // retry only if the random order number happened to be taken already
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
            throw err;
        }
    }
    throw new StoreError('Could not create your order. Please try again.', 500);
}

// Orders belonging to a signed-in customer
export async function listOrders(customerId: string) {
    const rows = await prisma.order.findMany({ where: { customerId }, orderBy: { createdAt: 'desc' }, include: { items: true } });
    return rows.map(toOrderDTO);
}

export async function getOrder(customerId: string, reference: string) {
    const row = await prisma.order.findFirst({ where: { customerId, reference }, include: { items: true } });
    return row ? toOrderDTO(row) : null;
}
