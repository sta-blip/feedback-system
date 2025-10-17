import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Button, Card } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getPlaceById, getReviewsByPlaceId } from '../services/firebaseService';
import { getCache, setCache } from '../utils/cacheManager';
import ErrorView from '../components/ErrorView';

const PlaceDetailsScreen = ({ route, navigation }) => {
  const { placeId } = route.params;
  const [place, setPlace] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadPlaceDetails();
  }, [placeId]);

  const loadPlaceDetails = async () => {
    try {
      setError(null);
      
      const cacheKey = `place_${placeId}`;
      const cached = await getCache(cacheKey);
      
      if (cached) {
        setPlace(cached.place);
        setReviews(cached.reviews);
        setLoading(false);
      }

      const [placeData, reviewsData] = await Promise.all([
        getPlaceById(placeId),
        getReviewsByPlaceId(placeId),
      ]);

      setPlace(placeData);
      setReviews(reviewsData);
      
      await setCache(cacheKey, { place: placeData, reviews: reviewsData });
    } catch (err) {
      setError(err.message || 'Failed to load place details');
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon
            key={star}
            name={star <= rating ? 'star' : 'star-outline'}
            size={20}
            color="#FFD700"
          />
        ))}
      </View>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  if (error || !place) {
    return (
      <ErrorView
        message={error || 'Place not found'}
        onRetry={loadPlaceDetails}
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.placeName}>{place.name}</Text>
          <Text style={styles.category}>{place.category}</Text>
          
          <View style={styles.ratingContainer}>
            {renderStars(Math.round(place.averageRating || 0))}
            <Text style={styles.ratingText}>
              {place.averageRating?.toFixed(1) || '0.0'}
            </Text>
            <Text style={styles.reviewCount}>
              ({place.totalReviews || 0} reviews)
            </Text>
          </View>

          {place.description && (
            <Text style={styles.description}>{place.description}</Text>
          )}

          {place.address && (
            <View style={styles.infoRow}>
              <Icon name="map-marker" size={20} color="#666" />
              <Text style={styles.infoText}>{place.address}</Text>
            </View>
          )}

          {place.phone && (
            <View style={styles.infoRow}>
              <Icon name="phone" size={20} color="#666" />
              <Text style={styles.infoText}>{place.phone}</Text>
            </View>
          )}
        </View>

        <Button
          mode="contained"
          onPress={() =>
            navigation.navigate('AddReview', {
              placeId: place.id,
              placeName: place.name,
            })
          }
          style={styles.reviewButton}
          icon="pencil"
        >
          Write a Review
        </Button>

        <View style={styles.reviewsSection}>
          <Text style={styles.sectionTitle}>Reviews</Text>
          
          {reviews.length === 0 ? (
            <View style={styles.emptyReviews}>
              <Icon name="comment-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No reviews yet</Text>
              <Text style={styles.emptySubtext}>Be the first to review!</Text>
            </View>
          ) : (
            reviews.map((review) => (
              <Card key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <View>
                    <Text style={styles.reviewAuthor}>
                      {review.userName || 'Anonymous'}
                    </Text>
                    <Text style={styles.reviewDate}>
                      {formatDate(review.createdAt)}
                    </Text>
                  </View>
                  {renderStars(review.rating)}
                </View>
                
                {review.comment && (
                  <Text style={styles.reviewComment}>{review.comment}</Text>
                )}
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    elevation: 2,
  },
  placeName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  category: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  starsContainer: {
    flexDirection: 'row',
    marginRight: 8,
  },
  ratingText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  reviewCount: {
    fontSize: 14,
    color: '#666',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    marginLeft: 8,
    color: '#666',
  },
  reviewButton: {
    margin: 16,
  },
  reviewsSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  emptyReviews: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 4,
  },
  reviewCard: {
    marginBottom: 12,
    padding: 16,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  reviewAuthor: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  reviewComment: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
});

export default PlaceDetailsScreen;