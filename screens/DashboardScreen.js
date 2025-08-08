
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
import { signOut } from "firebase/auth";
import { 
  collection, 
  onSnapshot, 
  doc, 
  deleteDoc, 
  addDoc, 
  query, 
  where, 
  getDocs 
} from "firebase/firestore";
import { auth, db } from "../firebase";

export default function DashboardScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up navigation header
    navigation.setOptions({
      headerShown: false,
    });

    // Listen to events with error handling
    const unsubscribeEvents = onSnapshot(
      collection(db, "events"), 
      (snapshot) => {
        const eventsList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setEvents(eventsList);
        setLoading(false);
      },
      (error) => {
        console.error("Events listener error:", error);
        setLoading(false);
        // Still allow the app to work without Firebase data
        setEvents([]);
      }
    );

    // Listen to favorites with error handling
    const favoritesQuery = query(
      collection(db, "favorites"),
      where("userId", "==", auth.currentUser.uid)
    );
    
    const unsubscribeFavorites = onSnapshot(
      favoritesQuery, 
      (snapshot) => {
        const favoriteIds = snapshot.docs.map(doc => doc.data().eventId);

        setFavorites(favoriteIds);
      },
      (error) => {
        console.error("Favorites listener error:", error);
        // Still allow the app to work without favorites
        setFavorites([]);
      }
    );

    return () => {
      unsubscribeEvents();
      unsubscribeFavorites();
    };
  }, [navigation]);

  const handleLogout = () => {
    Alert.alert("Confirm", "Do you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", onPress: () => {
        signOut(auth).then(() => {
          navigation.replace("SignIn");
        });
      }}
    ]);
  };

  const handleDeleteEvent = (eventId) => {
    Alert.alert(
      "Delete Event",
      "Are you sure you want to delete this event?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "events", eventId));
              Alert.alert("Success", "Event deleted successfully");
            } catch (error) {
              Alert.alert("Error", "Failed to delete event");
            }
          }
        }
      ]
    );
  };

  const handleToggleFavorite = async (eventId) => {
    try {
      if (favorites.includes(eventId)) {
        // Remove from favorites
        const q = query(
          collection(db, "favorites"),
          where("userId", "==", auth.currentUser.uid),
          where("eventId", "==", eventId)
        );
        const snapshot = await getDocs(q);
        snapshot.forEach(async (docSnapshot) => {
          await deleteDoc(doc(db, "favorites", docSnapshot.id));
        });
      } else {
        // Add to favorites
        await addDoc(collection(db, "favorites"), {
          userId: auth.currentUser.uid,
          eventId: eventId,
          createdAt: new Date().toISOString()
        });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update favorites");
    }
  };

  const renderEventItem = ({ item }) => {
    const isOwner = item.createdBy === auth.currentUser.uid;
    const isFavorite = favorites.includes(item.id);

    return (
      <View style={styles.eventCard}>
        <LinearGradient
          colors={isOwner ? ['#667eea', '#764ba2'] : ['#f093fb', '#f5576c']}
          style={styles.eventCardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.eventHeader}>
            <Text style={styles.eventTitle}>{item.title}</Text>
            <TouchableOpacity
              style={styles.favoriteIcon}
              onPress={() => handleToggleFavorite(item.id)}
            >
              <Text style={styles.favoriteIconText}>
                {isFavorite ? "❤️" : "🤍"}
              </Text>
            </TouchableOpacity>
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
          
          <View style={styles.eventFooter}>
            <Text style={styles.eventOwner}>
              {isOwner ? "👤 Created by you" : "👤 Public Event"}
            </Text>
            
            {isOwner && (
              <View style={styles.ownerActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => navigation.navigate("CreateEvent", { event: item })}
                >
                  <Text style={styles.actionButtonText}>✏️ Edit</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteEvent(item.id)}
                >
                  <Text style={styles.actionButtonText}>🗑️ Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </LinearGradient>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#667eea" />
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.loadingGradient}>
          <SafeAreaView edges={['top']} style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>Loading events...</Text>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      
      {/* Header with gradient background */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <SafeAreaView edges={['top']} style={styles.safeAreaHeader}>
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <View style={styles.userInfo}>
                <Text style={styles.appTitle}>EventHub</Text>
                <Text style={styles.welcomeText}>Welcome back!</Text>
                <Text style={styles.userEmail}>{auth.currentUser?.email}</Text>
              </View>
              <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
                <Text style={styles.logoutText}>🚪 Logout</Text>
              </TouchableOpacity>
            </View>
            

          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Content Area */}
      <View style={styles.content}>
        {events.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={styles.emptyText}>No events yet</Text>
            <Text style={styles.emptySubtext}>Create your first event to get started!</Text>
            <TouchableOpacity 
              style={styles.createEventButton}
              onPress={() => {
                console.log("Create Event from empty state");
                navigation.navigate("CreateEvent");
              }}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#667eea', '#764ba2']}
                style={styles.createEventButtonGradient}
              >
                <Text style={styles.createEventButtonText}>➕ Create Your First Event</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <FlatList
              data={events}
              renderItem={renderEventItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.eventsList}
            />
            
            {/* Bottom Navigation Bar */}
            <View style={styles.bottomNavigation}>
              <TouchableOpacity
                style={styles.navButton}
                onPress={() => navigation.navigate("CreateEvent")}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={['#667eea', '#764ba2']}
                  style={styles.navButtonGradient}
                >
                  <Text style={styles.navButtonIcon}>➕</Text>
                  <Text style={styles.navButtonText}>Create</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.navButton}
                onPress={() => navigation.navigate("Favorites")}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={['#ff6b6b', '#ee5a24']}
                  style={styles.navButtonGradient}
                >
                  <Text style={styles.navButtonIcon}>❤️</Text>
                  <Text style={styles.navButtonText}>Favorites</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    minHeight: 150,
  },
  safeAreaHeader: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  loadingGradient: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userInfo: {
    flex: 1,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  welcomeText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 5,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  logoutText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 100,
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
    paddingTop: -50,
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
    paddingBottom: 120,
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
    padding: 5,
  },
  favoriteIconText: {
    fontSize: 24,
  },
  eventDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 15,
    lineHeight: 22,
  },
  eventDetailsContainer: {
    marginBottom: 15,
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
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  eventOwner: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    fontStyle: 'italic',
  },
  ownerActions: {
    flexDirection: 'row',
  },
  editButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
  },
  deleteButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },

  createEventButton: {
    marginTop: 30,
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  createEventButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  createEventButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  bottomNavigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 15,
    paddingHorizontal: 20,
    paddingBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  navButton: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  navButtonGradient: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  navButtonIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  navButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
