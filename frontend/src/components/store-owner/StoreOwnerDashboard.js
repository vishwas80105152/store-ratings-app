import React, { useState, useEffect } from 'react';
import { Store, Star, Users, TrendingUp, Calendar, MapPin, Mail } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';

const StoreOwnerDashboard = () => {
  const { user } = useAuth();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOwnerStores();
  }, []);

  const fetchOwnerStores = async () => {
    try {
      // Get stores owned by the current user
      const response = await axios.get('/api/stores');
      const userStores = response.data.stores.filter(store => 
        store.owner_id === user.id || store.owner_email === user.email
      );
      setStores(userStores);
    } catch (error) {
      console.error('Error fetching stores:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-lg p-6 text-white">
        <h1 className="text-3xl font-bold mb-2">Store Owner Dashboard</h1>
        <p className="text-blue-100 text-lg">
          Welcome back, {user?.name}! Monitor your stores' performance and customer feedback.
        </p>
      </div>

      {/* Store Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Store className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {stores.length}
              </h3>
              <p className="text-gray-600">Total Stores</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Star className="h-8 w-8 text-yellow-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {stores.length > 0 
                  ? (stores.reduce((sum, store) => sum + store.average_rating, 0) / stores.length).toFixed(1)
                  : '0.0'
                }
              </h3>
              <p className="text-gray-600">Average Rating</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-lg">
              <Users className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {stores.reduce((sum, store) => sum + store.total_ratings, 0)}
              </h3>
              <p className="text-gray-600">Total Reviews</p>
            </div>
          </div>
        </div>
      </div>

      {/* Store Listings */}
      {stores.length > 0 ? (
        <div className="space-y-6">
          {stores.map((store) => (
            <StoreOwnerCard key={store.id} store={store} />
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <Store className="h-16 w-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No stores found</h3>
          <p className="text-gray-600">
            You don't have any stores registered yet. Contact an administrator to add your store.
          </p>
        </div>
      )}

      {/* Performance Insights */}
      {stores.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-700 mb-3">Top Performing Store</h4>
              {(() => {
                const topStore = stores.reduce((best, current) => 
                  current.average_rating > best.average_rating ? current : best
                );
                return (
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h5 className="font-semibold text-green-900">{topStore.name}</h5>
                    <div className="flex items-center mt-2">
                      <Star className="h-5 w-5 text-yellow-500 fill-current mr-1" />
                      <span className="text-green-700 font-medium">
                        {topStore.average_rating.toFixed(1)}/5
                      </span>
                    </div>
                    <p className="text-sm text-green-600 mt-1">
                      {topStore.total_ratings} reviews
                    </p>
                  </div>
                );
              })()}
            </div>

            <div>
              <h4 className="font-medium text-gray-700 mb-3">Recent Activity</h4>
              <div className="space-y-2">
                {stores.slice(0, 3).map((store) => (
                  <div key={store.id} className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{store.name}</span>
                    <span className="text-gray-900 font-medium">
                      {store.total_ratings} new reviews
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StoreOwnerCard = ({ store }) => {
  const [ratings, setRatings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStoreData();
  }, [store.id]);

  const fetchStoreData = async () => {
    setLoading(true);
    try {
      const [ratingsResponse, statsResponse] = await Promise.all([
        axios.get(`/api/ratings/${store.id}`),
        axios.get(`/api/ratings/${store.id}/stats`)
      ]);
      setRatings(ratingsResponse.data.ratings);
      setStats(statsResponse.data.stats);
    } catch (error) {
      console.error('Error fetching store data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`h-4 w-4 ${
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
    <div className="card">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
        {/* Store Info */}
        <div className="flex-1 mb-4 lg:mb-0">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{store.name}</h3>
              <div className="flex items-center text-sm text-gray-600 mb-1">
                <MapPin className="h-4 w-4 mr-1" />
                <span>{store.address}</span>
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Mail className="h-4 w-4 mr-1" />
                <span>{store.email}</span>
              </div>
            </div>
            
            <div className="text-right">
              <div className="flex items-center justify-end mb-1">
                {renderStars(store.average_rating)}
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {store.average_rating.toFixed(1)}
              </div>
              <div className="text-sm text-gray-500">
                {store.total_ratings} review{store.total_ratings !== 1 ? 's' : ''}
              </div>
            </div>
          </div>

          {/* Store Stats */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-gray-900">{stats.total_ratings}</div>
                <div className="text-gray-600">Total Ratings</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-green-600">{stats.five_star_count}</div>
                <div className="text-gray-600">5-Star</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-yellow-600">{stats.four_star_count}</div>
                <div className="text-gray-600">4-Star</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold text-orange-600">{stats.three_star_count}</div>
                <div className="text-gray-600">3-Star</div>
              </div>
            </div>
          )}
        </div>

        {/* Recent Ratings */}
        <div className="lg:ml-6 lg:w-80">
          <h4 className="font-medium text-gray-900 mb-3">Recent Reviews</h4>
          {loading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : ratings.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {ratings.slice(0, 5).map((rating) => (
                <div key={rating.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">{rating.user_name}</span>
                    <div className="flex items-center">
                      {renderStars(rating.rating)}
                    </div>
                  </div>
                  <p className="text-sm text-gray-600">{rating.user_email}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {formatDate(rating.created_at)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Star className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p>No reviews yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StoreOwnerDashboard; 