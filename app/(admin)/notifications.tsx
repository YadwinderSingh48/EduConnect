import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Notification } from '@/types';
import { format } from 'date-fns';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

export default function AdminNotificationsScreen() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Redirect if not admin
    if (user?.role !== 'admin') {
      router.replace('/(tabs)');
      return;
    }
    loadNotifications();
  }, [user]);

  const loadNotifications = async () => {
    try {
      const data = await apiService.getNotificationHistory();
      // Sort by date (newest first)
      const sorted = data.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setNotifications(sorted);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ThemedView style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              Notification History
            </ThemedText>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/(admin)/create')}
            >
              <ThemedText style={styles.addButtonText}>+ Create Content</ThemedText>
            </TouchableOpacity>
          </View>

          {notifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>No notifications sent</ThemedText>
            </View>
          ) : (
            notifications.map((notification) => (
              <View key={notification.id} style={styles.notificationCard}>
                <View style={styles.notificationHeader}>
                  <ThemedText type="defaultSemiBold" style={styles.notificationTitle}>
                    {notification.title}
                  </ThemedText>
                  <View
                    style={[
                      styles.typeBadge,
                      {
                        backgroundColor:
                          notification.type === 'alert'
                            ? '#ffcccc'
                            : notification.type === 'deadline'
                            ? '#ffddcc'
                            : notification.type === 'assignment'
                            ? '#ccddff'
                            : '#ccccff',
                      },
                    ]}
                  >
                    <ThemedText style={styles.typeText}>
                      {notification.type.toUpperCase()}
                    </ThemedText>
                  </View>
                </View>
                <ThemedText style={styles.notificationMessage} numberOfLines={3}>
                  {notification.message}
                </ThemedText>
                <ThemedText style={styles.notificationTime}>
                  Sent: {format(new Date(notification.createdAt), 'MMM dd, yyyy h:mm a')}
                </ThemedText>
                {notification.userId && (
                  <ThemedText style={styles.targetText}>Targeted to specific user</ThemedText>
                )}
                {notification.courseId && (
                  <ThemedText style={styles.targetText}>Targeted to course</ThemedText>
                )}
              </View>
            ))
          )}
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    flex: 1,
  },
  addButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  notificationCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 18,
    marginRight: 12,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  notificationMessage: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 8,
  },
  notificationTime: {
    fontSize: 12,
    opacity: 0.5,
  },
  targetText: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
    fontStyle: 'italic',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.5,
  },
});

