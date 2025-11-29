import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { Notification } from '@/types';
import { format } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

export default function NotificationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [notification, setNotification] = useState<Notification | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadNotification();
    }
  }, [id]);

  const loadNotification = async () => {
    try {
      const notifications = await apiService.getNotifications();
      const found = notifications.find((n) => n.id === id);
      if (found) {
        setNotification(found);
        // Mark as read if not already read
        if (!found.isRead) {
          try {
            await apiService.markNotificationAsRead(found.id);
            setNotification({ ...found, isRead: true });
          } catch (error) {
            console.error('Failed to mark notification as read:', error);
          }
        }
      } else {
        Alert.alert('Error', 'Notification not found');
        router.back();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load notification');
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'alert':
        return '#ff4444';
      case 'deadline':
        return '#ff8800';
      case 'assignment':
        return '#0088ff';
      default:
        return Colors.light.tint;
    }
  };

  if (isLoading || !notification) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <View style={styles.header}>
          <View
            style={[
              styles.typeIndicator,
              { backgroundColor: getTypeColor(notification.type) },
            ]}
          />
          <View style={styles.headerContent}>
            <ThemedText type="title" style={styles.title}>
              {notification.title}
            </ThemedText>
            <View style={styles.typeBadge}>
              <ThemedText style={styles.typeText}>
                {notification.type.toUpperCase()}
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.meta}>
          <ThemedText style={styles.metaText}>
            {format(new Date(notification.createdAt), 'MMMM dd, yyyy h:mm a')}
          </ThemedText>
          {notification.isRead && (
            <View style={styles.readBadge}>
              <ThemedText style={styles.readText}>Read</ThemedText>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.message}>{notification.message}</ThemedText>
        </View>

        {notification.assignmentId && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push(`/assignment/${notification.assignmentId}`)}
          >
            <ThemedText style={styles.actionButtonText}>View Assignment</ThemedText>
          </TouchableOpacity>
        )}

        {notification.courseId && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push(`/course/${notification.courseId}`)}
          >
            <ThemedText style={styles.actionButtonText}>View Course</ThemedText>
          </TouchableOpacity>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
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
    marginBottom: 16,
  },
  typeIndicator: {
    width: 4,
    borderRadius: 2,
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
    gap: 8,
  },
  title: {
    fontSize: 24,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#ddd',
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  metaText: {
    fontSize: 14,
    opacity: 0.6,
  },
  readBadge: {
    backgroundColor: '#ccffcc',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  readText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00aa00',
  },
  section: {
    marginBottom: 24,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    opacity: 0.8,
  },
  actionButton: {
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

