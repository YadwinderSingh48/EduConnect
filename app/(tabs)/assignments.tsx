import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { Assignment } from '@/types';
import { format, isPast } from 'date-fns';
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

export default function AssignmentsScreen() {
  const insets = useSafeAreaInsets();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    try {
      const data = await apiService.getAssignments();
      // Sort by deadline
      const sorted = data.sort((a, b) => 
        new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      );
      setAssignments(sorted);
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

  const getSubmissionStatus = (assignment: Assignment) => {
    const submission = assignment.submissions?.[0];
    if (!submission) {
      return isPast(new Date(assignment.deadline)) ? 'overdue' : 'pending';
    }
    return submission.status;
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
        <ThemedText type="title" style={styles.title}>
          Assignments
        </ThemedText>

        {assignments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>No assignments</ThemedText>
          </View>
        ) : (
          assignments.map((assignment) => {
            const status = getSubmissionStatus(assignment);
            const isOverdue = status === 'overdue';
            const isSubmitted = status === 'submitted' || status === 'graded' || status === 'late';
            const isGraded = status === 'graded';

            return (
              <TouchableOpacity
                key={assignment.id}
                style={[
                  styles.assignmentCard,
                  isOverdue && styles.overdueCard,
                  isGraded && styles.gradedCard,
                ]}
                onPress={() => router.push(`/assignment/${assignment.id}`)}
              >
                <View style={styles.assignmentHeader}>
                  <ThemedText type="defaultSemiBold" style={styles.assignmentTitle}>
                    {assignment.title}
                  </ThemedText>
                  <View
                    style={[
                      styles.statusBadge,
                      isOverdue && styles.overdueBadge,
                      isSubmitted && !isOverdue && styles.submittedBadge,
                      isGraded && styles.gradedBadge,
                    ]}
                  >
                    <ThemedText style={styles.statusText}>
                      {isOverdue ? 'Overdue' : isGraded ? 'Graded' : isSubmitted ? 'Submitted' : 'Pending'}
                    </ThemedText>
                  </View>
                </View>
                <ThemedText style={styles.assignmentDescription} numberOfLines={2}>
                  {assignment.description}
                </ThemedText>
                <View style={styles.assignmentFooter}>
                  <ThemedText style={[styles.deadline, isOverdue && styles.overdueText]}>
                    Due: {format(new Date(assignment.deadline), 'MMM dd, yyyy')}
                  </ThemedText>
                  <ThemedText style={styles.marks}>Max: {assignment.maxMarks} marks</ThemedText>
                </View>
                {isSubmitted && (
                  <View style={styles.submissionInfo}>
                    <ThemedText style={styles.submissionStatus}>
                      {isGraded ? '✓ Graded' : '✓ Submitted'}
                    </ThemedText>
                    {isGraded && assignment.submissions?.[0]?.marks !== undefined && (
                      <View style={styles.gradeContainer}>
                        <ThemedText style={styles.grade}>
                          Your Score: {assignment.submissions[0].marks}/{assignment.maxMarks}
                        </ThemedText>
                        {assignment.submissions[0].feedback && (
                          <TouchableOpacity
                            style={styles.reviewButton}
                            onPress={(e) => {
                              e.stopPropagation();
                              router.push(`/assignment/${assignment.id}`);
                            }}
                          >
                            <ThemedText style={styles.reviewButtonText}>View Review & Feedback</ThemedText>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            );
          })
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
  assignmentCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#ff4444',
  },
  gradedCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#00aa00',
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  assignmentTitle: {
    flex: 1,
    fontSize: 18,
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#ddd',
  },
  overdueBadge: {
    backgroundColor: '#ffcccc',
  },
  submittedBadge: {
    backgroundColor: '#ccffcc',
  },
  gradedBadge: {
    backgroundColor: '#ccffff',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  assignmentDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  assignmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deadline: {
    fontSize: 14,
    fontWeight: '600',
  },
  overdueText: {
    color: '#ff4444',
  },
  marks: {
    fontSize: 14,
    opacity: 0.6,
  },
  submissionInfo: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  submissionStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#00aa00',
    marginBottom: 8,
  },
  gradeContainer: {
    gap: 8,
  },
  grade: {
    fontSize: 16,
    fontWeight: '600',
    color: '#00aa00',
  },
  reviewButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  reviewButtonText: {
    color: '#fff',
    fontSize: 14,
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

