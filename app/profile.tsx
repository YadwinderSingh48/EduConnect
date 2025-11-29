import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Profile } from '@/types';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    bio: '',
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await apiService.getProfile();
      setProfile(data);
      setFormData({
        name: data.name,
        phone: data.phone || '',
        address: data.address || '',
        bio: data.bio || '',
      });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updated = await apiService.updateProfile(formData);
      setProfile(updated);
      setIsEditing(false);
      if (user) {
        updateUser({ ...user, name: updated.name });
      }
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = () => {
    router.push('/change-password');
  };

  const handleLogout = async () => {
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
  };

  const handleFeedback = () => {
    router.push('/feedback');
  };

  if (isLoading || !profile) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          Profile
        </ThemedText>

        <View style={styles.section}>
          <View style={styles.field}>
            <ThemedText style={styles.label}>Email</ThemedText>
            <ThemedText style={styles.value}>{profile.email}</ThemedText>
          </View>

          <View style={styles.field}>
            <ThemedText style={styles.label}>Full Name</ThemedText>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Enter your name"
              />
            ) : (
              <ThemedText style={styles.value}>{profile.name}</ThemedText>
            )}
          </View>

          <View style={styles.field}>
            <ThemedText style={styles.label}>Phone</ThemedText>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={formData.phone}
                onChangeText={(text) => setFormData({ ...formData, phone: text })}
                placeholder="Enter your phone"
                keyboardType="phone-pad"
              />
            ) : (
              <ThemedText style={styles.value}>{profile.phone || 'Not provided'}</ThemedText>
            )}
          </View>

          <View style={styles.field}>
            <ThemedText style={styles.label}>Address</ThemedText>
            {isEditing ? (
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.address}
                onChangeText={(text) => setFormData({ ...formData, address: text })}
                placeholder="Enter your address"
                multiline
                numberOfLines={3}
              />
            ) : (
              <ThemedText style={styles.value}>{profile.address || 'Not provided'}</ThemedText>
            )}
          </View>

          <View style={styles.field}>
            <ThemedText style={styles.label}>Bio</ThemedText>
            {isEditing ? (
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.bio}
                onChangeText={(text) => setFormData({ ...formData, bio: text })}
                placeholder="Enter your bio"
                multiline
                numberOfLines={4}
              />
            ) : (
              <ThemedText style={styles.value}>{profile.bio || 'Not provided'}</ThemedText>
            )}
          </View>

          <View style={styles.field}>
            <ThemedText style={styles.label}>Role</ThemedText>
            <ThemedText style={styles.value}>{user?.role.toUpperCase()}</ThemedText>
          </View>
        </View>

        {isEditing ? (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={() => {
                setIsEditing(false);
                setFormData({
                  name: profile.name,
                  phone: profile.phone || '',
                  address: profile.address || '',
                  bio: profile.bio || '',
                });
              }}
            >
              <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.saveButtonText}>Save</ThemedText>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actions}>
            {user?.role === 'admin' && (
              <TouchableOpacity
                style={[styles.button, styles.adminButton]}
                onPress={() => router.push('/(admin)')}
              >
                <ThemedText style={styles.buttonText}>Admin Panel</ThemedText>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.button}
              onPress={() => setIsEditing(true)}
            >
              <ThemedText style={styles.buttonText}>Edit Profile</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={handleChangePassword}>
              <ThemedText style={styles.buttonText}>Change Password</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={handleFeedback}>
              <ThemedText style={styles.buttonText}>Submit Feedback</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.logoutButton]} onPress={handleLogout}>
              <ThemedText style={styles.logoutButtonText}>Logout</ThemedText>
            </TouchableOpacity>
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
    marginBottom: 24,
  },
  section: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.7,
  },
  value: {
    fontSize: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  actions: {
    gap: 12,
  },
  button: {
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#ddd',
  },
  cancelButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#00aa00',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  adminButton: {
    backgroundColor: '#9c27b0',
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    marginTop: 12,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

