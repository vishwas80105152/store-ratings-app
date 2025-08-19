import React, { useState, useEffect } from 'react';
import { Search, Star, MapPin, Mail, Filter, SortAsc, SortDesc, Store } from 'lucide-react';
import axios from 'axios';
import StoreCard from './StoreCard';

const Stores = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filteredStores, setFilteredStores] = useState([]);

  useEffect(() => {
    fetchStores();
  }, []);

  useEffect(() => {
    filterAndSortStores();
  }, [stores, searchTerm, sortBy, sortOrder]);

  const fetchStores = async () => {
    try {
      const response = await axios.get('/api/stores');
      setStores(response.data.stores);
    } catch (error) {
      console.error('Error fetching stores:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortStores = () => {
    let filtered = stores.filter(store => {
      const matchesSearch = 
        store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        store.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        store.email.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });

    // Sort stores
    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      // Handle numeric values
      if (sortBy === 'average_rating' || sortBy === 'total_ratings') {
        aValue = parseFloat(aValue) || 0;
        bValue = parseFloat(bValue) || 0;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredStores(filtered);
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const SortButton = ({ field, label }) => (
    <button
      onClick={() => handleSort(field)}
      className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        sortBy === field
          ? 'bg-primary-100 text-primary-700'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      }`}
    >
      <span>{label}</span>
      {sortBy === field && (
        sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />
      )}
    </button>
  );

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stores</h1>
          <p className="mt-2 text-gray-600">
            Discover and rate stores in your area. Find the perfect place for your needs.
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <span className="text-sm text-gray-500">
            {filteredStores.length} store{filteredStores.length !== 1 ? 's' : ''} found
          </span>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search stores by name, address, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10 w-full"
            />
          </div>

          {/* Sort Options */}
          <div className="flex flex-wrap items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Sort by:</span>
            <SortButton field="name" label="Name" />
            <SortButton field="average_rating" label="Rating" />
            <SortButton field="total_ratings" label="Reviews" />
            <SortButton field="created_at" label="Date Added" />
          </div>
        </div>
      </div>

      {/* Stores Grid */}
      {filteredStores.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStores.map((store) => (
            <StoreCard key={store.id} store={store} onRatingUpdate={fetchStores} />
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <Store className="h-16 w-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No stores found</h3>
          <p className="text-gray-600">
            {searchTerm 
              ? `No stores match your search for "${searchTerm}"`
              : 'No stores are available at the moment.'
            }
          </p>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {/* Quick Stats */}
      {filteredStores.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card text-center">
            <div className="text-2xl font-bold text-primary-600">
              {filteredStores.length}
            </div>
            <div className="text-gray-600">Total Stores</div>
          </div>
          
          <div className="card text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {filteredStores.length > 0 
                ? (filteredStores.reduce((sum, store) => sum + store.average_rating, 0) / filteredStores.length).toFixed(1)
                : '0.0'
              }
            </div>
            <div className="text-gray-600">Average Rating</div>
          </div>
          
          <div className="card text-center">
            <div className="text-2xl font-bold text-green-600">
              {filteredStores.reduce((sum, store) => sum + store.total_ratings, 0)}
            </div>
            <div className="text-gray-600">Total Reviews</div>
          </div>
          
          <div className="card text-center">
            <div className="text-2xl font-bold text-blue-600">
              {filteredStores.filter(store => store.average_rating >= 4).length}
            </div>
            <div className="text-gray-600">Highly Rated</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stores; 