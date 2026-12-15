import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from '../motion/toast';
import { API_URL } from '../data/constants';

const errorText = (err, fallback) => err.response?.data?.message || fallback;

// All admin data and actions. The auth token is attached globally (src/lib/http.js).
export function useAdminData() {
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [u, p, o] = await Promise.all([
        axios.get(`${API_URL}/admin/users`),
        axios.get(`${API_URL}/admin/products`),
        axios.get(`${API_URL}/orders`),
      ]);
      setUsers(u.data || []);
      setProducts(p.data || []);
      setOrders(o.data || []);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const patchUser = (id, patch) => setUsers((list) => list.map((u) => (u._id === id ? { ...u, ...patch } : u)));
  const patchProduct = (id, patch) => setProducts((list) => list.map((p) => (p._id === id ? { ...p, ...patch } : p)));

  const toggleBan = async (user) => {
    try {
      const { data } = await axios.put(`${API_URL}/admin/users/${user._id}/status`);
      patchUser(user._id, { status: data.status });
      toast.success(data.status === 'banned' ? `${user.name} bloklandi` : `${user.name} blokdan chiqarildi`);
    } catch (err) {
      toast.error(errorText(err, "Holatni o'zgartirib bo'lmadi"));
    }
  };

  const toggleVerify = async (user) => {
    try {
      const { data } = await axios.put(`${API_URL}/admin/users/${user._id}/verify`);
      patchUser(user._id, { isVerified: data.isVerified });
      toast.success(data.isVerified ? `${user.shopName || user.name} tasdiqlandi` : 'Tasdiq bekor qilindi');
    } catch (err) {
      toast.error(errorText(err, "Tasdiqlashni o'zgartirib bo'lmadi"));
    }
  };

  const setProductStatus = async (product, nextStatus, reason) => {
    try {
      const { data } = await axios.put(`${API_URL}/admin/products/${product._id}/status`, { status: nextStatus, reason });
      patchProduct(product._id, { status: data.status, rejectReason: data.rejectReason });
      toast.success(nextStatus === 'approved' ? 'Mahsulot tasdiqlandi' : nextStatus === 'rejected' ? 'Mahsulot rad etildi' : 'Moderatsiyaga qaytarildi');
      return true;
    } catch (err) {
      toast.error(errorText(err, "Mahsulot holatini o'zgartirib bo'lmadi"));
      return false;
    }
  };

  const deleteProduct = async (product) => {
    try {
      await axios.delete(`${API_URL}/admin/products/${product._id}`);
      setProducts((list) => list.filter((p) => p._id !== product._id));
      toast.success("Mahsulot o'chirildi");
      return true;
    } catch (err) {
      toast.error(errorText(err, "Mahsulotni o'chirib bo'lmadi"));
      return false;
    }
  };

  const updateOrderStatus = async (order, nextStatus) => {
    try {
      const { data } = await axios.put(`${API_URL}/orders/${order._id}/status`, { status: nextStatus });
      setOrders((list) => list.map((o) => (o._id === order._id ? data : o)));
      toast.success('Buyurtma holati yangilandi');
      return data;
    } catch (err) {
      toast.error(errorText(err, "Buyurtma holatini o'zgartirib bo'lmadi"));
      return null;
    }
  };

  return {
    users, products, orders, status, reload: load,
    toggleBan, toggleVerify, setProductStatus, deleteProduct, updateOrderStatus,
  };
}
