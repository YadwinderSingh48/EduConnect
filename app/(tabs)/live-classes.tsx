import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { LiveClass } from '@/types';
import { format, isPast } from 'date-fns';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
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

export default function LiveClassesScreen() {
  const [classes, setClasses] = useState<LiveClass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await apiService.getLiveClasses();
      // Sort by scheduled time
      const sorted = data.sort((a, b) => 
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
      setClasses(sorted);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load live classes');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadClasses();
  };

  const handleJoinClass = async (classItem: LiveClass) => {
    if (isPast(new Date(classItem.scheduledAt))) {
      Alert.alert('Class Ended', 'This class has already ended.');
      return;
    }

    try {
      await WebBrowser.openBrowserAsync(classItem.meetingLink);
    } catch (error) {
      Alert.alert('Error', 'Failed to open meeting link');
    }
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  const upcomingClasses = classes.filter((c) => !isPast(new Date(c.scheduledAt)));
  const pastClasses = classes.filter((c) => isPast(new Date(c.scheduledAt)));

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          Live Classes
        </ThemedText>

        {/* Upcoming Classes */}
        {upcomingClasses.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Upcoming Classes
            </ThemedText>
            {upcomingClasses.map((classItem) => (
              <View key={classItem.id} style={styles.classCard}>
                <View style={styles.classContent}>
                  <ThemedText type="defaultSemiBold" style={styles.classTitle}>
                    {classItem.title}
                  </ThemedText>
                  <ThemedText style={styles.classDescription} numberOfLines={2}>
                    {classItem.description}
                  </ThemedText>
                  <View style={styles.classInfo}>
                    <ThemedText style={styles.classTime}>
                      {format(new Date(classItem.scheduledAt), 'MMM dd, yyyy h:mm a')}
                    </ThemedText>
                    <ThemedText style={styles.classDuration}>
                      Duration: {classItem.duration} min
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.instructor}>
                    Instructor: {classItem.instructor}
                  </ThemedText>
                </View>
                <TouchableOpacity
                  style={styles.joinButton}
                  onPress={() => handleJoinClass(classItem)}
                >
                  <ThemedText style={styles.joinButtonText}>Join Class</ThemedText>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Past Classes */}
        {pastClasses.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Past Classes
            </ThemedText>
            {pastClasses.map((classItem) => (
              <TouchableOpacity
                key={classItem.id}
                style={[styles.classCard, styles.pastClassCard]}
                onPress={() => router.push(`/live-class/${classItem.id}`)}
              >
                <View style={styles.classContent}>
                  <ThemedText type="defaultSemiBold" style={styles.classTitle}>
                    {classItem.title}
                  </ThemedText>
                  <ThemedText style={styles.classDescription} numberOfLines={2}>
                    {classItem.description}
                  </ThemedText>
                  <View style={styles.classInfo}>
                    <ThemedText style={styles.classTime}>
                      {format(new Date(classItem.scheduledAt), 'MMM dd, yyyy h:mm a')}
                    </ThemedText>
                    <ThemedText style={styles.classStatus}>Completed</ThemedText>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {classes.length === 0 && (
          <View style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>No live classes scheduled</ThemedText>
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
  title: {
    fontSize: 28,
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  classCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  pastClassCard: {
    opacity: 0.7,
  },
  classContent: {
    marginBottom: 12,
  },
  classTitle: {
    fontSize: 18,
    marginBottom: 8,
  },
  classDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  classInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  classTime: {
    fontSize: 14,
    fontWeight: '600',
  },
  classDuration: {
    fontSize: 14,
    opacity: 0.6,
  },
  classStatus: {
    fontSize: 14,
    color: '#00aa00',
    fontWeight: '600',
  },
  instructor: {
    fontSize: 14,
    opacity: 0.6,
  },
  joinButton: {
    backgroundColor: Colors.light.tint,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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

