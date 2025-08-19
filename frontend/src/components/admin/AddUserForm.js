import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AddUserForm = ({ onSuccess, onClose }) => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    address: '',
    role: 'normal_user',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await axios.post('/api/users', form);
      onSuccess && onSuccess();
      onClose && onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input name="name" value={form.name} onChange={handleChange} required className="input w-full" placeholder="Name" />
      <input name="email" value={form.email} onChange={handleChange} required className="input w-full" placeholder="Email" type="email" />
      <input name="password" value={form.password} onChange={handleChange} required className="input w-full" placeholder="Password" type="password" />
      <input name="address" value={form.address} onChange={handleChange} required className="input w-full" placeholder="Address" />
      <select name="role" value={form.role} onChange={handleChange} className="input w-full">
        <option value="normal_user">Normal User</option>
        <option value="system_admin">Admin</option>
      </select>
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? 'Adding...' : 'Add User'}</button>
    </form>
  );
};

export default AddUserForm;
