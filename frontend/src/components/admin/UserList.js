import React, { useState, useEffect } from 'react';
import axios from 'axios';

const UserList = ({ onUserClick }) => {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    const res = await axios.get(`/api/admin/users?${params.toString()}`);
    setUsers(res.data.users || []);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [filters]);

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <input name="name" placeholder="Name" className="input" value={filters.name} onChange={handleChange} />
        <input name="email" placeholder="Email" className="input" value={filters.email} onChange={handleChange} />
        <input name="address" placeholder="Address" className="input" value={filters.address} onChange={handleChange} />
        <select name="role" className="input" value={filters.role} onChange={handleChange}>
          <option value="">All Roles</option>
          <option value="normal_user">Normal User</option>
          <option value="system_admin">Admin</option>
          <option value="store_owner">Store Owner</option>
        </select>
      </div>
      {loading ? <div>Loading...</div> : (
        <table className="min-w-full bg-white border">
          <thead>
            <tr>
              <th className="border px-2 py-1">Name</th>
              <th className="border px-2 py-1">Email</th>
              <th className="border px-2 py-1">Address</th>
              <th className="border px-2 py-1">Role</th>
              <th className="border px-2 py-1">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td className="border px-2 py-1">{user.name}</td>
                <td className="border px-2 py-1">{user.email}</td>
                <td className="border px-2 py-1">{user.address}</td>
                <td className="border px-2 py-1">{user.role}</td>
                <td className="border px-2 py-1">
                  <button className="btn-secondary text-xs" onClick={() => onUserClick(user)}>View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default UserList;
