import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Assignment } from '@/types';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminAssignmentsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Redirect if not admin
    if (user?.role !== 'admin') {
      router.replace('/(tabs)');
      return;
    }
    loadAssignments();
  }, [user]);

  const loadAssignments = async () => {
    try {
      // Admin can see all assignments
      const data = await apiService.getAssignments();
      setAssignments(data);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load assignments');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAssignments();
  };

  const handleDeleteAssignment = (assignment: Assignment) => {
    Alert.alert(
      'Delete Assignment',
      `Are you sure you want to delete "${assignment.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteAssignment(assignment.id);
              setAssignments((prev) => prev.filter((a) => a.id !== assignment.id));
              Alert.alert('Success', 'Assignment deleted successfully');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete assignment');
            }
          },
        },
      ]
    );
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
        contentContainerStyle={{ paddingTop: insets.top }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ThemedView style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              Assignment Management
            </ThemedText>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/(admin)/create')}
            >
              <ThemedText style={styles.addButtonText}>+ Create Content</ThemedText>
            </TouchableOpacity>
          </View>

          {assignments.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>No assignments</ThemedText>
            </View>
          ) : (
            assignments.map((assignment) => (
              <TouchableOpacity
                key={assignment.id}
                style={styles.assignmentCard}
                onPress={() => router.push(`/(admin)/grade-submissions?id=${assignment.id}`)}
              >
                <View style={styles.assignmentHeader}>
                  <View style={styles.assignmentContent}>
                    <ThemedText type="defaultSemiBold" style={styles.assignmentTitle}>
                      {assignment.title}
                    </ThemedText>
                    <ThemedText style={styles.assignmentDescription} numberOfLines={2}>
                      {assignment.description}
                    </ThemedText>
                    <View style={styles.assignmentMeta}>
                      <ThemedText style={styles.metaText}>
                        Due: {format(new Date(assignment.deadline), 'MMM dd, yyyy')}
                      </ThemedText>
                      <ThemedText style={styles.metaText}>
                        Max Marks: {assignment.maxMarks}
                      </ThemedText>
                      <ThemedText style={styles.metaText}>
                        Submissions: {assignment.submissions?.length || 0}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.clickHint}>
                      Tap to view and grade submissions
                    </ThemedText>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteAssignment(assignment);
                    }}
                  >
                    <ThemedText style={styles.deleteButtonText}>Delete</ThemedText>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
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
  assignmentCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  assignmentContent: {
    flex: 1,
    marginRight: 12,
  },
  assignmentTitle: {
    fontSize: 18,
    marginBottom: 8,
  },
  assignmentDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  assignmentMeta: {
    gap: 4,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 12,
    opacity: 0.6,
  },
  clickHint: {
    fontSize: 12,
    color: Colors.light.tint,
    fontStyle: 'italic',
    marginTop: 8,
  },
  deleteButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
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

