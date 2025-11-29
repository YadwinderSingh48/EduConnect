import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { LiveClass } from '@/types';
import { format, isPast } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LiveClassDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [classItem, setClassItem] = useState<LiveClass | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const {top} = useSafeAreaInsets();

  useEffect(() => {
    if (id) {
      loadClass();
    }
  }, [id]);

  const loadClass = async () => {
    try {
      const classes = await apiService.getLiveClasses();
      const found = classes.find((c) => c.id === id);
      if (found) {
        setClassItem(found);
      } else {
        Alert.alert('Error', 'Live class not found');
        router.back();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load live class details');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinClass = async () => {
    if (!classItem) return;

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

  if (isLoading || !classItem) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  const isEnded = isPast(new Date(classItem.scheduledAt));
  const isOngoing = classItem.status === 'ongoing';

  return (
    <ScrollView style={[styles.container, {paddingTop:top}]}>
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          {classItem.title}
        </ThemedText>

        <View style={styles.meta}>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Scheduled Date:</ThemedText>
            <ThemedText style={styles.metaValue}>
              {format(new Date(classItem.scheduledAt), 'MMMM dd, yyyy')}
            </ThemedText>
          </View>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Time:</ThemedText>
            <ThemedText style={styles.metaValue}>
              {format(new Date(classItem.scheduledAt), 'h:mm a')}
            </ThemedText>
          </View>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Duration:</ThemedText>
            <ThemedText style={styles.metaValue}>{classItem.duration} minutes</ThemedText>
          </View>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Instructor:</ThemedText>
            <ThemedText style={styles.metaValue}>{classItem.instructor}</ThemedText>
          </View>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Status:</ThemedText>
            <ThemedText
              style={[
                styles.metaValue,
                isEnded && styles.ended,
                isOngoing && styles.ongoing,
              ]}
            >
              {classItem.status.toUpperCase()}
            </ThemedText>
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Description
          </ThemedText>
          <ThemedText style={styles.description}>{classItem.description}</ThemedText>
        </View>

        {!isEnded && (
          <TouchableOpacity style={styles.joinButton} onPress={handleJoinClass}>
            <ThemedText style={styles.joinButtonText}>Join Live Class</ThemedText>
          </TouchableOpacity>
        )}

        {isEnded && (
          <View style={styles.endedCard}>
            <ThemedText style={styles.endedText}>This class has ended</ThemedText>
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
    marginBottom: 16,
  },
  meta: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 14,
  },
  ended: {
    color: '#ff4444',
    fontWeight: '600',
  },
  ongoing: {
    color: '#00aa00',
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    opacity: 0.7,
    lineHeight: 24,
  },
  joinButton: {
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  endedCard: {
    backgroundColor: '#ffcccc',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
  },
  endedText: {
    fontSize: 16,
    color: '#ff4444',
    textAlign: 'center',
    fontWeight: '600',
  },
});

