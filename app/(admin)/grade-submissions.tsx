import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Assignment, AssignmentSubmission } from '@/types';
import { format } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function GradeSubmissionsScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  // Handle both string and array cases (web vs mobile)
  const assignmentId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmission | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [marks, setMarks] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isGrading, setIsGrading] = useState(false);

  useEffect(() => {
    if (assignmentId) {
      loadData();
    } else {
      // If no id, stop loading and show error
      setIsLoading(false);
      setError('Assignment ID is missing');
      const errorMessage = 'Assignment ID is missing. Please go back and try again.';
      if (Platform.OS === 'web') {
        if (window.confirm(errorMessage + '\n\nClick OK to go back.')) {
          router.back();
        }
      } else {
        Alert.alert('Error', errorMessage, [
          {
            text: 'Go Back',
            onPress: () => router.back(),
          },
        ]);
      }
    }
  }, [assignmentId]);

  const loadData = async () => {
    if (!assignmentId) {
      setIsLoading(false);
      setError('Assignment ID is missing');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      console.log('Loading assignment with ID:', assignmentId);
      const [assignmentData, submissionsData] = await Promise.all([
        apiService.getAssignmentDetails(assignmentId),
        apiService.getAssignmentSubmissions(assignmentId),
      ]);
      console.log('Assignment loaded:', assignmentData);
      console.log('Submissions loaded:', submissionsData.length);
      setAssignment(assignmentData);
      setSubmissions(submissionsData);
    } catch (error: any) {
      console.error('Error loading grade submissions:', error);
      const errorMessage = error.message || 'Failed to load submissions';
      setError(errorMessage);
      
      if (Platform.OS === 'web') {
        const retry = window.confirm(`${errorMessage}\n\nClick OK to retry, or Cancel to go back.`);
        if (retry) {
          loadData();
        } else {
          router.back();
        }
      } else {
        Alert.alert('Error', errorMessage, [
          {
            text: 'Retry',
            onPress: () => loadData(),
          },
          {
            text: 'Go Back',
            style: 'cancel',
            onPress: () => router.back(),
          },
        ]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGradeSubmission = (submission: AssignmentSubmission) => {
    setSelectedSubmission(submission);
    setMarks(submission.marks?.toString() || '');
    setFeedback(submission.feedback || '');
    setShowGradeModal(true);
  };

  const handleSaveGrade = async () => {
    if (!selectedSubmission || !assignmentId) return;

    const marksNum = parseFloat(marks);
    if (isNaN(marksNum) || marksNum < 0) {
      Alert.alert('Error', 'Please enter a valid marks value');
      return;
    }

    if (assignment && marksNum > assignment.maxMarks) {
      Alert.alert('Error', `Marks cannot exceed maximum marks (${assignment.maxMarks})`);
      return;
    }

    setIsGrading(true);
    try {
      await apiService.gradeSubmission(assignmentId, selectedSubmission.id, marksNum, feedback.trim());
      if (Platform.OS === 'web') {
        window.alert('Submission graded successfully');
      } else {
        Alert.alert('Success', 'Submission graded successfully');
      }
      setShowGradeModal(false);
      loadData(); // Reload submissions
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to grade submission';
      if (Platform.OS === 'web') {
        window.alert(errorMessage);
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setIsGrading(false);
    }
  };

  const handleViewSubmission = async (fileUrl: string) => {
    try {
      await Linking.openURL(fileUrl);
    } catch (error) {
      Alert.alert('Error', 'Failed to open submission file');
    }
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={styles.loadingText}>Loading submissions...</ThemedText>
      </ThemedView>
    );
  }

  if (error && !assignment) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText type="title" style={styles.errorTitle}>Error</ThemedText>
        <ThemedText style={styles.errorText}>{error}</ThemedText>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>Go Back</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.retryButton} onPress={loadData}>
          <ThemedText style={styles.retryButtonText}>Retry</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (!assignment) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText type="title" style={styles.errorTitle}>Assignment Not Found</ThemedText>
        <ThemedText style={styles.errorText}>The assignment could not be loaded.</ThemedText>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>Go Back</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: insets.top }}
      >
        <ThemedView style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            {assignment.title}
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Max Marks: {assignment.maxMarks} | Submissions: {submissions.length}
          </ThemedText>

          {submissions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>No submissions yet</ThemedText>
            </View>
          ) : (
            submissions.map((submission) => (
              <View key={submission.id} style={styles.submissionCard}>
                <View style={styles.submissionHeader}>
                  <View style={styles.studentInfo}>
                    <ThemedText type="defaultSemiBold" style={styles.studentName}>
                      {(submission as any).studentName || 'Unknown Student'}
                    </ThemedText>
                    <ThemedText style={styles.studentEmail}>
                      {(submission as any).studentEmail || ''}
                    </ThemedText>
                    <ThemedText style={styles.submittedDate}>
                      Submitted: {format(new Date(submission.submittedAt), 'MMM dd, yyyy h:mm a')}
                    </ThemedText>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      submission.status === 'graded' && styles.gradedBadge,
                      submission.status === 'late' && styles.lateBadge,
                    ]}
                  >
                    <ThemedText style={styles.statusText}>
                      {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                    </ThemedText>
                  </View>
                </View>

                {submission.marks !== undefined && (
                  <View style={styles.gradeInfo}>
                    <ThemedText style={styles.gradeText}>
                      Marks: {submission.marks}/{assignment.maxMarks}
                    </ThemedText>
                  </View>
                )}

                {submission.feedback && (
                  <View style={styles.feedbackContainer}>
                    <ThemedText style={styles.feedbackLabel}>Feedback:</ThemedText>
                    <ThemedText style={styles.feedbackText}>{submission.feedback}</ThemedText>
                  </View>
                )}

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.viewButton}
                    onPress={() => handleViewSubmission(submission.fileUrl)}
                  >
                    <ThemedText style={styles.viewButtonText}>View Submission</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.gradeButton}
                    onPress={() => handleGradeSubmission(submission)}
                  >
                    <ThemedText style={styles.gradeButtonText}>
                      {submission.status === 'graded' ? 'Update Grade' : 'Grade'}
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ThemedView>
      </ScrollView>

      {/* Grade Modal */}
      <Modal
        visible={showGradeModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowGradeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText type="title" style={styles.modalTitle}>
                Grade Submission
              </ThemedText>
              <TouchableOpacity onPress={() => setShowGradeModal(false)}>
                <ThemedText style={styles.closeButton}>✕</ThemedText>
              </TouchableOpacity>
            </View>

            {selectedSubmission && (
              <View style={styles.modalBody}>
                <ThemedText style={styles.modalStudentName}>
                  {(selectedSubmission as any).studentName || 'Unknown Student'}
                </ThemedText>

                <View style={styles.inputContainer}>
                  <ThemedText style={styles.label}>
                    Marks (Max: {assignment.maxMarks}) <ThemedText style={styles.required}>*</ThemedText>
                  </ThemedText>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter marks"
                    placeholderTextColor="#999"
                    value={marks}
                    onChangeText={setMarks}
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.inputContainer}>
                  <ThemedText style={styles.label}>Feedback (Optional)</ThemedText>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Enter feedback for the student"
                    placeholderTextColor="#999"
                    value={feedback}
                    onChangeText={setFeedback}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.saveButton, isGrading && styles.saveButtonDisabled]}
                  onPress={handleSaveGrade}
                  disabled={isGrading}
                >
                  {isGrading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <ThemedText style={styles.saveButtonText}>Save Grade</ThemedText>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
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
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    opacity: 0.7,
  },
  errorTitle: {
    fontSize: 24,
    marginBottom: 12,
    color: '#ff4444',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#666',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  retryButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 28,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 24,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.5,
  },
  submissionCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  submissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 18,
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 4,
  },
  submittedDate: {
    fontSize: 12,
    opacity: 0.6,
  },
  statusBadge: {
    backgroundColor: '#ddd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  gradedBadge: {
    backgroundColor: '#ccffcc',
  },
  lateBadge: {
    backgroundColor: '#ffcccc',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gradeInfo: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  gradeText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.tint,
  },
  feedbackContainer: {
    marginBottom: 12,
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  feedbackText: {
    fontSize: 14,
    opacity: 0.7,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  viewButton: {
    flex: 1,
    backgroundColor: '#4caf50',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  gradeButton: {
    flex: 1,
    backgroundColor: Colors.light.tint,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  gradeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    flex: 1,
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
  },
  modalBody: {
    gap: 16,
  },
  modalStudentName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  required: {
    color: '#ff4444',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    minHeight: 100,
  },
  saveButton: {
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

