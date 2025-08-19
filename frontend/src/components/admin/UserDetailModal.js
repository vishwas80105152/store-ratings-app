import React, { useEffect, useState } from 'react';
import axios from 'axios';

const UserDetailModal = ({ user, onClose }) => {
  const [storeRating, setStoreRating] = useState(null);

  useEffect(() => {
    if (user?.role === 'store_owner') {
      axios.get(`/api/stores?owner_id=${user.id}`)
        .then(res => {
          const stores = res.data.stores || [];
          if (stores.length > 0) setStoreRating(stores[0].average_rating);
        });
    }
  }, [user]);

  if (!user) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-lg font-semibold mb-4">User Details</h3>
        <div className="mb-2"><b>Name:</b> {user.name}</div>
        <div className="mb-2"><b>Email:</b> {user.email}</div>
        <div className="mb-2"><b>Address:</b> {user.address}</div>
        <div className="mb-2"><b>Role:</b> {user.role.replace('_', ' ')}</div>
        {user.role === 'store_owner' && (
          <div className="mb-2"><b>Store Rating:</b> {storeRating !== null ? Number(storeRating).toFixed(1) : 'N/A'}</div>
        )}
        <button className="btn-secondary w-full mt-4" onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default UserDetailModal;
