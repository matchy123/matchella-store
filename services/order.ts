import axiosInstance from '@/lib/axiosInstance';

//GET User's orders
export const getUserOrders = async () => {
    const response = await axiosInstance.get('/orders');
    return response.data;
};

export const getOrderDetails = async (orderId:string) => {
    const response = await axiosInstance.get(`/orders/${orderId}`);
    return response.data;
};

// PLACE AN ORDER from the current bag (demo checkout; the backend phase adds real M-Pesa confirmation)
export const placeOrder = async (shippingAddress: ShippingAddress) => {
    const response = await axiosInstance.post('/orders', { shippingAddress });
    return response.data;
};

// CURRENT USER PROFILE
export const getMe = async () => {
    const response = await axiosInstance.get('/auth/me');
    return response.data;
};
