# Quick Start: Using Existing Firebase Project

If you already have a Firebase project, you can use it for EduConnect. Here's how:

## Step 1: Get Your Firebase Configuration

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your **existing Firebase project**
3. Click the **gear icon** (⚙️) > **Project Settings**
4. Scroll down to **Your apps** section
5. If you have a web app, click on it
   - If you don't have a web app, click **"</> Add app"** > **Web**
   - Give it a nickname (e.g., "EduConnect")
6. Copy the Firebase configuration values:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

## Step 2: Configure Environment Variables

1. Create a `.env` file in the project root (copy from `.env.example`)
2. Add your Firebase configuration:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key-here
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
```

## Step 3: Enable Required Services

Make sure these services are enabled in your Firebase project:

### Authentication
1. Go to **Authentication** > **Get Started** (if not enabled)
2. Enable **Email/Password** sign-in method:
   - Click on **Email/Password**
   - Toggle **Enable**
   - Click **Save**

### Firestore Database
1. Go to **Firestore Database**
2. If not created, click **Create database**
3. Choose **Start in production mode** (we'll set rules in next step)
4. Select a location close to your users

### Firebase Storage
1. Go to **Storage**
2. If not enabled, click **Get Started**
3. Choose **Start in production mode**
4. Select the same location as Firestore

## Step 4: Set Security Rules

### Firestore Rules
Go to **Firestore Database** > **Rules** and paste:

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
  }
}
```

### Storage Rules
Go to **Storage** > **Rules** and paste:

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
    
    // Assignment submissions - students can upload, admins can read
    match /assignments/{assignmentId}/{allPaths=**} {
      allow read: if request.auth != null && 
                    firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin';
      allow write: if request.auth != null && 
                     request.resource.size < 10 * 1024 * 1024; // 10MB limit
    }
  }
}
```

Click **Publish** after setting rules.

## Step 5: Test Your Setup

1. Restart your Expo dev server:
   ```bash
   yarn start
   ```

2. Try registering a new user in the app

3. Verify in Firebase Console:
   - **Authentication**: New user should appear
   - **Firestore Database**: `users` and `profiles` collections should be created
   - Check that data is being saved correctly

## Important Notes

✅ **You can use an existing Firebase project** - no need to create a new one  
✅ **Multiple apps can share the same Firebase project** - each app has its own config  
✅ **Existing data is safe** - EduConnect uses its own collections (users, courses, etc.)  
✅ **Same billing** - All apps in the project share the same billing/quota  

⚠️ **Security Rules**: Make sure to update Firestore and Storage rules as shown above  
⚠️ **Service Enablement**: Ensure Auth, Firestore, and Storage are enabled  
⚠️ **Environment Variables**: Restart Expo dev server after changing `.env` file  

## Troubleshooting

**Q: Will this affect my existing apps?**  
A: No, each app has separate configuration. Just make sure security rules allow both apps to work.

**Q: Can I use the same Firebase project for production and development?**  
A: Yes, but it's recommended to create separate projects for dev/prod. You can create a new project for EduConnect if you prefer isolation.

**Q: Do I need to create a new web app?**  
A: Only if you don't have one. You can add multiple web apps to the same Firebase project.

## Next Steps

Once configured, you can:
1. Start using the app - all data will be stored in your Firebase project
2. Create an admin user (register normally, then set `role: 'admin'` in Firestore)
3. Add courses and content through the admin panel

For detailed setup, see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)

