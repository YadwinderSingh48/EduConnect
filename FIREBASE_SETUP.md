# Firebase Setup Guide for EduConnect

This guide will help you set up Firebase for the EduConnect app.

## Step 1: Use Existing or Create New Firebase Project

You have two options:

### Option A: Use Existing Firebase Project (Recommended if you already have one)
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your existing Firebase project
3. Skip to Step 2 to add a web app or use existing web app credentials

### Option B: Create New Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Follow the setup wizard:
   - Enter project name (e.g., "EduConnect")
   - Enable/disable Google Analytics (optional)
   - Click "Create project"

## Step 2: Register Your Web App (or Use Existing)

### If you don't have a web app in your project:
1. In Firebase Console, click the Web icon (`</>`)
2. Register your app:
   - App nickname: "EduConnect Web" (or any name you prefer)
   - Check "Also set up Firebase Hosting" (optional)
3. Copy the Firebase configuration object

### If you already have a web app:
1. Go to **Project Settings** (gear icon) > **General** tab
2. Scroll down to **Your apps** section
3. Find your web app (or add a new one)
4. Copy the Firebase configuration object (it's in the SDK setup section)

## Step 3: Configure Environment Variables

1. Create a `.env` file in the project root (copy from `.env.example`)
2. Add your Firebase configuration:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
```

## Step 4: Enable Firebase Services

### Enable Authentication

1. Go to **Authentication** > **Get Started**
2. Enable **Email/Password** sign-in method:
   - Click "Email/Password"
   - Toggle "Enable"
   - Click "Save"

### Enable Firestore Database

1. Go to **Firestore Database** > **Create database**
2. Choose security rules:
   - **Start in production mode** (for production)
   - **Start in test mode** (for development - allows read/write for 30 days)
3. Select a location (choose closest to your users)

### Set Firestore Security Rules

Go to **Firestore Database** > **Rules** and update:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own user document
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Profiles - users can read/write their own
    match /profiles/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Courses - authenticated users can read, admins can write
    match /courses/{courseId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      
      // Subjects
      match /subjects/{subjectId} {
        allow read: if request.auth != null;
        allow write: if request.auth != null && 
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
        
        // Materials
        match /materials/{materialId} {
          allow read: if request.auth != null;
          allow write: if request.auth != null && 
                         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
        }
        
        // Assignments
        match /assignments/{assignmentId} {
          allow read: if request.auth != null;
          allow write: if request.auth != null && 
                         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
          
          // Submissions - students can create, read own
          match /submissions/{submissionId} {
            allow read: if request.auth != null && 
                          (resource.data.studentId == request.auth.uid ||
                           get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
            allow create: if request.auth != null && 
                            request.resource.data.studentId == request.auth.uid;
            allow update: if request.auth != null && 
                            (resource.data.studentId == request.auth.uid ||
                             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
          }
        }
      }
    }
    
    // Notifications - users can read their own
    match /notifications/{notificationId} {
      allow read: if request.auth != null && 
                    (resource.data.userId == request.auth.uid ||
                     resource.data.userId == null);
      allow write: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Live Classes - authenticated users can read
    match /liveClasses/{classId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Feedback - users can create, admins can read
    match /feedback/{feedbackId} {
      allow create: if request.auth != null;
      allow read: if request.auth != null && 
                    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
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

### Enable Firebase Storage

1. Go to **Storage** > **Get started**
2. Choose security rules:
   - **Start in production mode** (restrictive)
   - **Start in test mode** (for development)
3. Select same location as Firestore

### Set Storage Security Rules

Go to **Storage** > **Rules** and update:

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

## Step 5: Create Indexes (Required for Some Features)

Firestore requires composite indexes for queries that combine `where` clauses with `orderBy` on different fields.

**Easiest Method:** When you run the app, if a query needs an index, Firebase will show an error with a direct link. Just click the link and create the index!

**Manual Method:** See [FIRESTORE_INDEXES.md](./FIRESTORE_INDEXES.md) for detailed instructions.

### Quick Index Creation Guide:

1. Go to **Firestore Database** > **Indexes** tab
2. Click **"Create Index"**
3. Create these indexes:

#### Index 1: Notifications by User
- **Collection:** `notifications`
- **Fields:** `userId` (Ascending), `createdAt` (Descending)

#### Index 2: Live Classes
- **Collection:** `liveClasses`
- **Fields:** `scheduledAt` (Ascending)

#### Index 3: Live Classes by Course
- **Collection:** `liveClasses`
- **Fields:** `courseId` (Ascending), `scheduledAt` (Ascending)

For complete instructions and automated setup, see [FIRESTORE_INDEXES.md](./FIRESTORE_INDEXES.md).

## Step 6: Test Your Setup

1. Start your Expo app: `yarn start`
2. Try registering a new user
3. Check Firebase Console to verify:
   - User appears in Authentication
   - User document created in Firestore `users` collection
   - Profile document created in Firestore `profiles` collection

## Creating an Admin User

To create an admin user:

1. Register a user normally through the app
2. Go to Firebase Console > Firestore Database
3. Find the user document in `users` collection
4. Edit the document and set `role: "admin"`
5. Save the document

## Firebase Emulator Suite (Optional)

For local development, you can use Firebase Emulators:

1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Init emulators: `firebase init emulators`
4. Start emulators: `firebase emulators:start`
5. Set `EXPO_PUBLIC_USE_FIREBASE_EMULATOR=true` in `.env`

## Troubleshooting

### "Firebase: Error (auth/invalid-api-key)"
- Check that all environment variables are set correctly
- Restart your Expo dev server after changing `.env`

### "Permission denied" errors
- Check Firestore Security Rules
- Verify user authentication status
- Ensure user has correct role in Firestore

### File upload fails
- Check Storage Security Rules
- Verify file size is under limit (10MB default)
- Ensure user has write permissions

## Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Storage Security Rules](https://firebase.google.com/docs/storage/security)
- [Expo Firebase Guide](https://docs.expo.dev/guides/using-firebase/)

