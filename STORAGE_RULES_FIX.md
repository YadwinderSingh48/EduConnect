# Firebase Storage Rules Fix for Assignment Submissions

## Problem
Students are getting `storage/unauthorized` errors when trying to submit assignments because the current Storage rules don't properly allow students to upload files.

## Solution
Update your Firebase Storage rules to allow students to upload and read their own assignment submission files.

## Steps to Fix

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Storage** > **Rules**
4. Replace the assignment submissions rule with the following:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Materials - authenticated users can read, admins can write
    match /materials/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                     firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Assignment submissions - students can upload/read their own, admins can read all
    match /assignments/{assignmentId}/{fileName} {
      // Students can upload files with their own user ID in the filename
      allow write: if request.auth != null && 
                     request.resource.size < 10 * 1024 * 1024 && // 10MB limit
                     fileName.matches('.*' + request.auth.uid + '.*'); // File must contain user's UID
      
      // Students can read their own files, admins can read all
      allow read: if request.auth != null && 
                    (fileName.matches('.*' + request.auth.uid + '.*') || // Own file
                     firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin'); // Or admin
    }
  }
}
```

5. Click **Publish** to save the rules

## How It Works

- **File naming**: The app uploads files with the pattern `{userId}-{timestamp}.pdf`
- **Write permission**: Students can only upload files that contain their own user ID in the filename
- **Read permission**: 
  - Students can read files containing their own user ID
  - Admins can read all files
- **File size limit**: 10MB maximum per file

## Testing

After updating the rules:
1. Try submitting an assignment as a student
2. The upload should succeed
3. Admin should be able to view all submissions

## Alternative: Simpler Rule (Less Secure)

If the regex matching doesn't work, you can use this simpler rule (less secure but functional):

```javascript
match /assignments/{assignmentId}/{fileName} {
  allow write: if request.auth != null && 
                 request.resource.size < 10 * 1024 * 1024; // 10MB limit
  allow read: if request.auth != null;
}
```

**Note**: This allows any authenticated user to read/write any assignment file. Use only for testing.

