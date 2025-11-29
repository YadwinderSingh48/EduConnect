import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Assignment, AssignmentSubmission } from '@/types';
import { format, isPast } from 'date-fns';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

export default function AssignmentDetailScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  // Handle both string and array cases (web vs mobile)
  const assignmentId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<AssignmentSubmission | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Redirect admin users to assignments list - they should access submissions through assignments tab
    if (isAdmin) {
      router.replace('/(admin)/assignments');
      return;
    }

    if (assignmentId) {
      loadAssignment();
      loadMySubmission();
    }
  }, [assignmentId, isAdmin]);

  const loadAssignment = async () => {
    if (!assignmentId) {
      Alert.alert('Error', 'Assignment ID is missing');
      setIsLoading(false);
      return;
    }

    try {
      console.log('Loading assignment:', assignmentId);
      const data = await apiService.getAssignmentDetails(assignmentId);
      console.log('Assignment loaded:', data);
      setAssignment(data);
    } catch (error: any) {
      console.error('Error loading assignment:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to load assignment details. Please try again.',
        [
          {
            text: 'Retry',
            onPress: () => loadAssignment(),
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => router.back(),
          },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const loadMySubmission = async () => {
    if (!assignmentId) return;
    try {
      const submissions = await apiService.getMySubmissions();
      const mySubmission = submissions.find((s) => s.assignmentId === assignmentId);
      setSubmission(mySubmission || null);
    } catch (error) {
      console.error('Failed to load submission:', error);
    }
  };

  const handleSubmitAssignment = async () => {
    if (!assignmentId) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      setIsSubmitting(true);
      const file = result.assets[0];
      
      // Upload file
      const submission = await apiService.submitAssignment(assignmentId, file.uri);
      setSubmission(submission);
      Alert.alert('Success', 'Assignment submitted successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to submit assignment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadDocument = async (url: string) => {
    try {
      const downloadUrl = url.startsWith('http') 
        ? url 
        : `https://api.educonnect.example.com${url}`;
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloadUrl);
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to download document');
    }
  };

  if (isLoading || !assignment) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  const isOverdue = isPast(new Date(assignment.deadline));
  const hasSubmission = !!submission;
  const isGraded = submission?.status === 'graded';

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          {assignment.title}
        </ThemedText>

        <View style={styles.meta}>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Due Date:</ThemedText>
            <ThemedText style={[styles.metaValue, isOverdue && styles.overdue]}>
              {format(new Date(assignment.deadline), 'MMM dd, yyyy h:mm a')}
            </ThemedText>
          </View>
          <View style={styles.metaRow}>
            <ThemedText style={styles.metaLabel}>Max Marks:</ThemedText>
            <ThemedText style={styles.metaValue}>{assignment.maxMarks}</ThemedText>
          </View>
          {hasSubmission && (
            <View style={styles.metaRow}>
              <ThemedText style={styles.metaLabel}>Status:</ThemedText>
              <ThemedText
                style={[
                  styles.metaValue,
                  isGraded && styles.graded,
                  submission.status === 'late' && styles.late,
                ]}
              >
                {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
              </ThemedText>
            </View>
          )}
          {isGraded && submission.marks !== undefined && (
            <View style={styles.metaRow}>
              <ThemedText style={styles.metaLabel}>Your Score:</ThemedText>
              <ThemedText style={[styles.metaValue, styles.graded]}>
                {submission.marks}/{assignment.maxMarks}
              </ThemedText>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Description
          </ThemedText>
          <ThemedText style={styles.description}>{assignment.description}</ThemedText>
        </View>

        {assignment.documents && assignment.documents.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Assignment Documents
            </ThemedText>
            {assignment.documents.map((doc, index) => (
              <TouchableOpacity
                key={index}
                style={styles.documentButton}
                onPress={() => handleDownloadDocument(doc)}
              >
                <ThemedText style={styles.documentText}>📄 Document {index + 1}</ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {hasSubmission && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Your Submission
            </ThemedText>
            <View style={styles.submissionCard}>
              <ThemedText style={styles.submissionText}>
                Submitted: {format(new Date(submission.submittedAt), 'MMM dd, yyyy h:mm a')}
              </ThemedText>
              <ThemedText style={[styles.statusText, submission.status === 'late' && styles.lateStatus]}>
                Status: {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
              </ThemedText>
            </View>
          </View>
        )}

        {isGraded && submission && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Review & Feedback
            </ThemedText>
            <View style={[styles.submissionCard, styles.reviewCard]}>
              {submission.marks !== undefined && (
                <View style={styles.marksContainer}>
                  <ThemedText style={styles.marksLabel}>Your Score</ThemedText>
                  <ThemedText style={styles.marksValue}>
                    {submission.marks} / {assignment.maxMarks}
                  </ThemedText>
                  <ThemedText style={styles.percentage}>
                    {((submission.marks / assignment.maxMarks) * 100).toFixed(1)}%
                  </ThemedText>
                </View>
              )}
              {submission.feedback && (
                <View style={styles.feedbackSection}>
                  <ThemedText style={styles.feedbackLabel}>Instructor Feedback:</ThemedText>
                  <View style={styles.feedbackBox}>
                    <ThemedText style={styles.feedbackText}>{submission.feedback}</ThemedText>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {!hasSubmission && !isOverdue && (
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleSubmitAssignment}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.submitButtonText}>Submit Assignment</ThemedText>
            )}
          </TouchableOpacity>
        )}

        {isOverdue && !hasSubmission && (
          <View style={styles.overdueCard}>
            <ThemedText style={styles.overdueText}>This assignment is overdue</ThemedText>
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
  overdue: {
    color: '#ff4444',
    fontWeight: '600',
  },
  graded: {
    color: '#00aa00',
    fontWeight: '600',
  },
  late: {
    color: '#ff8800',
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
  documentButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  documentText: {
    fontSize: 14,
  },
  submissionCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
  },
  submissionText: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#00aa00',
  },
  lateStatus: {
    color: '#ff8800',
  },
  reviewCard: {
    backgroundColor: '#e8f5e9',
    borderWidth: 2,
    borderColor: '#00aa00',
  },
  marksContainer: {
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  marksLabel: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.7,
    marginBottom: 8,
  },
  marksValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00aa00',
    marginBottom: 4,
  },
  percentage: {
    fontSize: 16,
    opacity: 0.7,
  },
  feedbackSection: {
    marginTop: 8,
  },
  feedbackLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  feedbackBox: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: Colors.light.tint,
  },
  feedbackText: {
    fontSize: 15,
    lineHeight: 22,
    opacity: 0.8,
  },
  submitButton: {
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  overdueCard: {
    backgroundColor: '#ffcccc',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
  },
  overdueText: {
    fontSize: 16,
    color: '#ff4444',
    textAlign: 'center',
    fontWeight: '600',
  },
});

