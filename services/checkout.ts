import axiosInstance from '@/lib/axiosInstance';

// Start checkout: creates the order (items held for 5 minutes) and sends the M-Pesa prompt
export const startCheckout = async (shippingAddress: ShippingAddress, payPhone: string) => {
    const response = await axiosInstance.post('/checkout', { shippingAddress, payPhone });
    return response.data as { reference: string; promptSent: boolean; message: string; holdUntil: string };
};

// Payment status while the customer pays
export const checkoutStatus = async (reference: string) => {
    const response = await axiosInstance.get(`/checkout/${reference}`);
    return response.data as {
        state: 'pending' | 'paid' | 'failed' | 'expired';
        message: string;
        receipt?: string | null;
        holdUntil?: string;
        order?: Order | null;
    };
};

// Send a new prompt (after a failed attempt, or with a different number)
export const retryCheckout = async (reference: string, payPhone: string) => {
    const response = await axiosInstance.post(`/checkout/${reference}/retry`, { payPhone });
    return response.data as { reference: string; promptSent: boolean; message: string; holdUntil: string };
};
