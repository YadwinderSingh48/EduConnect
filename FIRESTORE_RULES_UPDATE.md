# Firestore Security Rules Update Required

## Important: Update Your Firestore Rules

To fix the "insufficient permissions" error when assigning courses, you need to add rules for the `enrollments` collection in your Firestore security rules.

### Steps to Update:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Firestore Database** > **Rules**
4. Add the following rules for the `enrollments` collection:

```javascript
// Add this section to your existing rules (before the closing brace)
// Enrollments - students can read their own, admins can read/write all
match /enrollments/{enrollmentId} {
  allow read: if request.auth != null && 
                (resource.data.studentId == request.auth.uid ||
                 get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
  allow write: if request.auth != null && 
                 get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
}
```

### Complete Rules Example:

Your complete rules should look like this (with the enrollments section added):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // ... existing rules ...
    
    // Enrollments - students can read their own, admins can read/write all
    match /enrollments/{enrollmentId} {
      allow read: if request.auth != null && 
                    (resource.data.studentId == request.auth.uid ||
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
      allow write: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

5. Click **Publish** to save the rules

### What These Rules Do:

- **Read**: Students can read their own enrollments, admins can read all enrollments
- **Write**: Only admins can create, update, or delete enrollments

### After Updating:

1. Wait a few seconds for the rules to propagate
2. Try assigning a course to a student again
3. The "insufficient permissions" error should be resolved

### Troubleshooting:

If you still see permission errors:
1. Verify your user document has `role: 'admin'` in Firestore
2. Check that you're logged in with the admin account
3. Ensure the rules were published successfully
4. Try logging out and logging back in

