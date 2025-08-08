import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { collection, query, where, onSnapshot, doc, deleteDoc, getDocs } from "firebase/firestore";
import { auth, db } from "../firebase";

export default function FavoritesScreen({ navigation }) {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, "favorites"),
      where("userId", "==", auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const favoriteEventIds = snapshot.docs.map(doc => doc.data().eventId);
      
      if (favoriteEventIds.length === 0) {
        setFavorites([]);
        setLoading(false);
        return;
      }

      // Get all events that are favorited
      const eventsQuery = query(collection(db, "events"));
      const eventsUnsubscribe = onSnapshot(eventsQuery, (eventsSnapshot) => {
        const allEvents = eventsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        const favoriteEvents = allEvents.filter(event => 
          favoriteEventIds.includes(event.id)
        );
        
        setFavorites(favoriteEvents);
        setLoading(false);
      });

      return () => eventsUnsubscribe();
    });

    return () => unsubscribe();
  }, []);

  const handleRemoveFromFavorites = (eventId) => {
    Alert.alert(
      "Remove from Favorites",
      "Are you sure you want to remove this event from your favorites?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              const q = query(
                collection(db, "favorites"),
                where("userId", "==", auth.currentUser.uid),
                where("eventId", "==", eventId)
              );
              
              const snapshot = await getDocs(q);
              snapshot.forEach(async (docSnapshot) => {
                await deleteDoc(doc(db, "favorites", docSnapshot.id));
              });
              
              Alert.alert("Success", "Event removed from favorites");
            } catch (error) {
              Alert.alert("Error", "Failed to remove from favorites");
            }
          }
        }
      ]
    );
  };

  const renderFavoriteItem = ({ item }) => (
    <View style={styles.eventCard}>
      <LinearGradient
        colors={['#ff6b6b', '#ee5a24']}
        style={styles.eventCardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.eventHeader}>
          <Text style={styles.eventTitle}>{item.title}</Text>
          <Text style={styles.favoriteIcon}>❤️</Text>
        </View>
        
        <Text style={styles.eventDescription}>{item.description}</Text>
        
        <View style={styles.eventDetailsContainer}>
          <View style={styles.eventDetailRow}>
            <Text style={styles.eventDetailIcon}>📅</Text>
            <Text style={styles.eventDetails}>{item.date}</Text>
          </View>
          <View style={styles.eventDetailRow}>
            <Text style={styles.eventDetailIcon}>⏰</Text>
            <Text style={styles.eventDetails}>{item.time}</Text>
          </View>
          <View style={styles.eventDetailRow}>
            <Text style={styles.eventDetailIcon}>📍</Text>
            <Text style={styles.eventDetails}>{item.location}</Text>
          </View>
        </View>
        
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => handleRemoveFromFavorites(item.id)}
        >
          <Text style={styles.removeButtonText}>🗑️ Remove from Favorites</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor="#ff6b6b" />
        <LinearGradient colors={['#ff6b6b', '#ee5a24']} style={styles.loadingGradient}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>Loading favorites...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#ff6b6b" />
      <LinearGradient
        colors={['#ff6b6b', '#ee5a24']}
        style={styles.header}
      >
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>❤️ My Favorites</Text>
        <Text style={styles.headerSubtitle}>Your saved events</Text>
      </LinearGradient>

      <View style={styles.content}>
        {favorites.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>💔</Text>
            <Text style={styles.emptyText}>No favorites yet</Text>
            <Text style={styles.emptySubtext}>
              Add events to favorites from the dashboard to see them here
            </Text>
          </View>
        ) : (
          <FlatList
            data={favorites}
            renderItem={renderFavoriteItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.eventsList}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 30,
    alignItems: 'center',
    position: 'relative',
  },
  loadingGradient: {
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    top: 25,
    right: 30,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginTop: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 18,
    color: '#fff',
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  eventsList: {
    paddingBottom: 20,
  },
  eventCard: {
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  eventCardGradient: {
    padding: 20,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    marginRight: 10,
  },
  favoriteIcon: {
    fontSize: 24,
  },
  eventDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 15,
    lineHeight: 22,
  },
  eventDetailsContainer: {
    marginBottom: 20,
  },
  eventDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventDetailIcon: {
    fontSize: 16,
    marginRight: 10,
    width: 20,
  },
  eventDetails: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
  },
  removeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});