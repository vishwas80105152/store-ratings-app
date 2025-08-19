import React, { useState, useEffect } from 'react';
import { Star, MapPin, Mail, Calendar, Users } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const StoreCard = ({ store, onRatingUpdate }) => {
  const { user } = useAuth();
  const [userRating, setUserRating] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRatingForm, setShowRatingForm] = useState(false);

  useEffect(() => {
    if (user?.role === 'normal_user') {
      fetchUserRating();
    }
  }, [store.id, user]);

  const fetchUserRating = async () => {
    try {
      const response = await axios.get(`/api/ratings/${store.id}/my-rating`);
      setUserRating(response.data.rating);
    } catch (error) {
      if (error.response?.status !== 404) {
        console.error('Error fetching user rating:', error);
      }
    }
  };

  const handleRatingSubmit = async (rating) => {
    if (!user || user.role !== 'normal_user') {
      toast.error('Only normal users can rate stores');
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post(`/api/ratings/${store.id}`, { rating });
      setUserRating({ rating, created_at: new Date().toISOString() });
      setShowRatingForm(false);
      toast.success(userRating ? 'Rating updated successfully!' : 'Rating submitted successfully!');
      
      if (onRatingUpdate) {
        onRatingUpdate();
      }
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to submit rating';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRatingDelete = async () => {
    if (!userRating) return;

    try {
      await axios.delete(`/api/ratings/${store.id}`);
      setUserRating(null);
      toast.success('Rating deleted successfully!');
      
      if (onRatingUpdate) {
        onRatingUpdate();
      }
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to delete rating';
      toast.error(message);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getRatingColor = (rating) => {
    if (rating >= 4) return 'text-green-600';
    if (rating >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  const renderStars = (rating, size = 'h-4 w-4') => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`${size} ${
              i < rating
                ? 'text-yellow-500 fill-current'
                : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="card hover:shadow-lg transition-shadow duration-200">
      {/* Store Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">{store.name}</h3>
          <div className="flex items-center text-sm text-gray-600 mb-1">
            <MapPin className="h-4 w-4 mr-1" />
            <span className="truncate">{store.address}</span>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Mail className="h-4 w-4 mr-1" />
            <span className="truncate">{store.email}</span>
          </div>
        </div>
        
        {/* Rating Display */}
        <div className="text-right ml-4">
          <div className="flex items-center justify-end mb-1">
            {renderStars(store.average_rating, 'h-5 w-5')}
          </div>
          <div className={`text-lg font-bold ${getRatingColor(store.average_rating)}`}>
            {!isNaN(Number(store.average_rating)) ? Number(store.average_rating).toFixed(1) : 'N/A'}
          </div>
          <div className="text-sm text-gray-500">
            {store.total_ratings} review{store.total_ratings !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Store Info */}
      <div className="grid grid-cols-2 gap-4 mb-4 text-sm text-gray-600">
        <div className="flex items-center">
          <Calendar className="h-4 w-4 mr-2" />
          <span>Added {formatDate(store.created_at)}</span>
        </div>
        <div className="flex items-center">
          <Users className="h-4 w-4 mr-2" />
          <span>{store.total_ratings} ratings</span>
        </div>
      </div>

      {/* User Rating Section */}
      {user?.role === 'normal_user' && (
        <div className="border-t border-gray-200 pt-4">
          {userRating ? (
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-gray-600">Your rating:</span>
                <div className="flex items-center mt-1">
                  {renderStars(userRating.rating)}
                  <span className="ml-2 text-sm font-medium text-gray-900">
                    {userRating.rating}/5
                  </span>
                </div>
                <span className="text-xs text-gray-500">
                  Rated on {formatDate(userRating.created_at)}
                </span>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowRatingForm(true)}
                  className="btn-secondary text-sm px-3 py-1"
                  disabled={isSubmitting}
                >
                  Update
                </button>
                <button
                  onClick={handleRatingDelete}
                  className="btn-danger text-sm px-3 py-1"
                  disabled={isSubmitting}
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-3">Haven't rated this store yet?</p>
              <button
                onClick={() => setShowRatingForm(true)}
                className="btn-primary text-sm px-4 py-2"
                disabled={isSubmitting}
              >
                Rate Store
              </button>
            </div>
          )}
        </div>
      )}

      {/* Rating Form Modal */}
      {showRatingForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Rate {store.name}
            </h3>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select your rating:
              </label>
              <div className="flex justify-center space-x-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => handleRatingSubmit(rating)}
                    disabled={isSubmitting}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Star className="h-8 w-8 text-yellow-500 fill-current" />
                    <span className="block text-xs text-gray-600 mt-1">{rating}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowRatingForm(false)}
                className="btn-secondary flex-1"
                disabled={isSubmitting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex space-x-2 mt-4">
        <button
          onClick={() => window.open(`mailto:${store.email}`, '_blank')}
          className="btn-secondary flex-1 text-sm py-2"
        >
          Contact Store
        </button>
        <button
          onClick={() => {
            // You could implement a map view or directions feature here
            toast.success('Map feature coming soon!');
          }}
          className="btn-primary flex-1 text-sm py-2"
        >
          Get Directions
        </button>
      </div>
    </div>
  );
};

export default StoreCard;