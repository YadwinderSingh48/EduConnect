import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Assignment, Course, LiveClass, Notification } from '@/types';
import { format } from 'date-fns';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [courses, setCourses] = useState<Course[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [upcomingClasses, setUpcomingClasses] = useState<LiveClass[]>([]);
  const [pendingAssignments, setPendingAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [coursesData, notificationsData, classesData, assignmentsData] = await Promise.all([
        apiService.getEnrolledCourses(),
        apiService.getNotifications(),
        apiService.getUpcomingClasses(),
        apiService.getAssignments(),
      ]);

      setCourses(coursesData);
      setNotifications(notificationsData.slice(0, 5));
      setUpcomingClasses(classesData.slice(0, 3));
      
      // Filter pending assignments (not submitted or not graded)
      const now = new Date();
      const pending = assignmentsData.filter(
        (assignment) => new Date(assignment.deadline) > now
      );
      setPendingAssignments(pending.slice(0, 5));
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <ThemedView style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <ThemedText type="title" style={styles.greeting}>
              Welcome, {user?.name}!
            </ThemedText>
            <ThemedText style={styles.subtitle}>Here's what's happening today</ThemedText>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={async () => {
              if (Platform.OS === 'web') {
                // Use browser's native confirm dialog for web
                const confirmed = window.confirm('Are you sure you want to logout?');
                if (confirmed) {
                  try {
                    await logout();
                    router.replace('/(auth)/login');
                  } catch (error: any) {
                    window.alert(error.message || 'Failed to logout');
                  }
                }
              } else {
                // Use React Native Alert for mobile platforms
                Alert.alert('Logout', 'Are you sure you want to logout?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await logout();
                        router.replace('/(auth)/login');
                      } catch (error: any) {
                        Alert.alert('Error', error.message || 'Failed to logout');
                      }
                    },
                  },
                ]);
              }
            }}
          >
            <ThemedText style={styles.logoutButtonText}>Logout</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/courses')}
          >
            <ThemedText type="subtitle" style={styles.statNumber}>
              {courses.length}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Enrolled Courses</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/assignments')}
          >
            <ThemedText type="subtitle" style={styles.statNumber}>
              {pendingAssignments.length}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Pending Assignments</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/notifications')}
          >
            <ThemedText type="subtitle" style={styles.statNumber}>
              {notifications.filter((n) => !n.isRead).length}
            </ThemedText>
            <ThemedText style={styles.statLabel}>New Notifications</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Upcoming Live Classes */}
        {upcomingClasses.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Upcoming Live Classes
              </ThemedText>
              <TouchableOpacity onPress={() => router.push('/(tabs)/live-classes')}>
                <ThemedText style={styles.seeAll}>See All</ThemedText>
              </TouchableOpacity>
            </View>

            {upcomingClasses.map((classItem) => (
              <TouchableOpacity
                key={classItem.id}
                style={styles.classCard}
                onPress={() => router.push(`/live-class/${classItem.id}`)}
              >
                <View style={styles.classCardContent}>
                  <ThemedText type="defaultSemiBold" style={styles.classTitle}>
                    {classItem.title}
                  </ThemedText>
                  <ThemedText style={styles.classTime}>
                    {format(new Date(classItem.scheduledAt), 'MMM dd, h:mm a')}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Notifications */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Recent Notifications
            </ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/notifications')}>
              <ThemedText style={styles.seeAll}>See All</ThemedText>
            </TouchableOpacity>
          </View>

          {notifications.length === 0 ? (
            <ThemedText style={styles.emptyText}>No notifications</ThemedText>
          ) : (
            notifications.map((notification) => (
              <TouchableOpacity
                key={notification.id}
                style={[
                  styles.notificationCard,
                  !notification.isRead && styles.unreadNotification,
                ]}
                onPress={() => router.push(`/notification/${notification.id}`)}
              >
                <View style={styles.notificationContent}>
                  <ThemedText type="defaultSemiBold" style={styles.notificationTitle}>
                    {notification.title}
                  </ThemedText>
                  <ThemedText style={styles.notificationMessage} numberOfLines={2}>
                    {notification.message}
                  </ThemedText>
                  <ThemedText style={styles.notificationTime}>
                    {format(new Date(notification.createdAt), 'MMM dd, h:mm a')}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Pending Assignments */}
        {pendingAssignments.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Pending Assignments
              </ThemedText>
              <TouchableOpacity onPress={() => router.push('/(tabs)/assignments')}>
                <ThemedText style={styles.seeAll}>See All</ThemedText>
              </TouchableOpacity>
            </View>

            {pendingAssignments.map((assignment) => (
              <TouchableOpacity
                key={assignment.id}
                style={styles.assignmentCard}
                onPress={() => router.push(`/assignment/${assignment.id}`)}
              >
                <View style={styles.assignmentContent}>
                  <ThemedText type="defaultSemiBold" style={styles.assignmentTitle}>
                    {assignment.title}
                  </ThemedText>
                  <ThemedText style={styles.assignmentDeadline}>
                    Due: {format(new Date(assignment.deadline), 'MMM dd, yyyy')}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))}
          </View>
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
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerContent: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  seeAll: {
    color: Colors.light.tint,
    fontSize: 14,
  },
  classCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  classCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  classTitle: {
    flex: 1,
    fontSize: 16,
  },
  classTime: {
    fontSize: 14,
    opacity: 0.7,
  },
  notificationCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  unreadNotification: {
    backgroundColor: '#e3f2fd',
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.tint,
  },
  notificationContent: {
    gap: 4,
  },
  notificationTitle: {
    fontSize: 16,
  },
  notificationMessage: {
    fontSize: 14,
    opacity: 0.7,
  },
  notificationTime: {
    fontSize: 12,
    opacity: 0.5,
    marginTop: 4,
  },
  assignmentCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  assignmentContent: {
    gap: 4,
  },
  assignmentTitle: {
    fontSize: 16,
  },
  assignmentDeadline: {
    fontSize: 14,
    opacity: 0.7,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.5,
    padding: 20,
  },
});
