import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Store, Star, MapPin, Mail } from 'lucide-react';
import axios from 'axios';

const Dashboard = () => {
  const { user } = useAuth();
  const [recentStores, setRecentStores] = useState([]);
  const [userRatings, setUserRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [storesResponse, ratingsResponse] = await Promise.all([
          axios.get('/api/stores?limit=5'),
          axios.get('/api/ratings/user-ratings')
        ]);

        setRecentStores(storesResponse.data.stores);
        setUserRatings(ratingsResponse.data.ratings || []);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg shadow-lg p-6 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name}!</h1>
        <p className="text-primary-100 text-lg">
          Discover and rate stores in your area. Your feedback helps other users make informed decisions.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/stores"
          className="card hover:shadow-md transition-shadow duration-200 group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-primary-100 rounded-lg group-hover:bg-primary-200 transition-colors duration-200">
              <Store className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Browse Stores</h3>
              <p className="text-gray-600">Explore and rate stores</p>
            </div>
          </div>
        </Link>

        <Link
          to="/profile"
          className="card hover:shadow-md transition-shadow duration-200 group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors duration-200">
              <Star className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">My Ratings</h3>
              <p className="text-gray-600">View and manage your ratings</p>
            </div>
          </div>
        </Link>

        <div className="card bg-gray-50">
          <div className="flex items-center">
            <div className="p-3 bg-gray-200 rounded-lg">
              <MapPin className="h-8 w-8 text-gray-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Your Location</h3>
              <p className="text-gray-600 text-sm">{user?.address}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Stores */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Recent Stores</h2>
          <Link
            to="/stores"
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            View all stores →
          </Link>
        </div>

        {recentStores.length > 0 ? (
          <div className="space-y-4">
            {recentStores.map((store) => (
              <div
                key={store.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
              >
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{store.name}</h3>
                  <div className="flex items-center mt-1 text-sm text-gray-600">
                    <MapPin className="h-4 w-4 mr-1" />
                    {store.address}
                  </div>
                  <div className="flex items-center mt-1 text-sm text-gray-600">
                    <Mail className="h-4 w-4 mr-1" />
                    {store.email}
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-yellow-500 mr-1" />
                      <span className="font-medium text-gray-900">
                        {store.average_rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {store.total_ratings} ratings
                    </p>
                  </div>
                  <Link
                    to={`/stores/${store.id}`}
                    className="btn-primary text-sm px-3 py-1"
                  >
                    Rate Store
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Store className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>No stores available yet.</p>
          </div>
        )}
      </div>

      {/* User's Recent Ratings */}
      {userRatings.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Your Recent Ratings</h2>
          <div className="space-y-4">
            {userRatings.slice(0, 5).map((rating) => (
              <div
                key={rating.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{rating.store_name}</h3>
                  <p className="text-sm text-gray-600">{rating.store_address}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < rating.rating
                            ? 'text-yellow-500 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(rating.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card text-center">
          <div className="text-2xl font-bold text-primary-600 mb-2">
            {userRatings.length}
          </div>
          <div className="text-gray-600">Stores Rated</div>
        </div>
        
        <div className="card text-center">
          <div className="text-2xl font-bold text-green-600 mb-2">
            {recentStores.length}
          </div>
          <div className="text-gray-600">Available Stores</div>
        </div>
        
        <div className="card text-center">
          <div className="text-2xl font-bold text-yellow-600 mb-2">
            {userRatings.length > 0 
              ? (userRatings.reduce((sum, r) => sum + r.rating, 0) / userRatings.length).toFixed(1)
              : '0.0'
            }
          </div>
          <div className="text-gray-600">Average Rating Given</div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 