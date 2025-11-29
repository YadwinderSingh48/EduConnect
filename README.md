# EduConnect - Educational Platform Mobile App

A comprehensive educational platform built with React Native and Expo, supporting iOS, Android, and Web platforms. EduConnect provides a complete learning management system with separate interfaces for students and administrators.

## Features

### Authentication Module
- ✅ Email/Password registration and login
- ✅ JWT token generation and validation
- ✅ Password reset via email
- ✅ Secure session management
- ✅ Role-based access (Student/Admin)
- ✅ Profile management (view/edit details)

### Student Panel Features

#### Dashboard
- Personalized home screen
- Enrolled courses overview
- Upcoming live classes widget
- Recent notifications feed
- Pending assignments counter

#### Course Management
- Browse enrolled courses
- View course details and subjects
- Subject-wise content organization
- Course progress tracking

#### Study Materials
- View/download PDFs
- Access multimedia content
- Material categorization by subject

#### Assignments
- View assignment briefs
- Download assignment documents
- Submit assignments (file upload)
- Track submission status
- View deadlines

#### Notifications
- Real-time push notifications
- In-app notification center
- Notification categories (Info, Alerts, Deadlines)
- Mark as read/unread

#### Live Classes
- View scheduled classes
- Join meeting links
- Receive class reminders

#### Additional Features
- Change password
- Feedback submission
- Logout functionality

### Admin Panel Features

#### User Management
- View all students
- Search users by name/email/course
- Enable/disable accounts
- Reset user passwords
- Activity logs

#### Course Management
- Create/edit/delete courses
- Add subjects to courses
- Set course schedules
- Manage course descriptions

#### Content Upload
- Upload study materials (PDFs, videos)
- Link materials to subjects
- Edit/delete existing content
- Organize content by categories

#### Assignment Management
- Create assignments
- Set deadlines
- View submission statuses
- Download student submissions

#### Notification Sender
- Create custom notifications
- Target all users or specific groups
- Schedule notifications
- View notification history

## Tech Stack

- **Framework**: React Native with Expo
- **Backend**: Firebase (Authentication, Firestore, Storage)
- **Navigation**: Expo Router
- **State Management**: React Context API
- **Storage**: AsyncStorage (local), Firebase Firestore (cloud)
- **File Handling**: Expo Document Picker, Firebase Storage
- **Notifications**: Expo Notifications, Firebase Cloud Messaging (ready)
- **Styling**: StyleSheet with Themed Components
- **TypeScript**: Full type safety

## Project Structure

```
EduConnect/
├── app/                    # Expo Router app directory
│   ├── (auth)/            # Authentication screens
│   ├── (tabs)/            # Main tab navigation
│   ├── profile.tsx        # User profile
│   ├── course/[id].tsx    # Course details
│   ├── assignment/[id].tsx # Assignment details
│   └── ...
├── components/            # Reusable components
│   ├── ui/               # UI components
│   └── Header.tsx        # App header
├── contexts/             # React contexts
│   └── AuthContext.tsx   # Authentication context
├── services/             # API services
│   └── api.ts            # API client
├── types/                # TypeScript types
│   └── index.ts          # Type definitions
├── constants/            # Constants and config
│   ├── theme.ts          # Theme colors
│   └── config.ts         # App configuration
└── hooks/                # Custom hooks
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo CLI (install globally: `npm install -g expo-cli`)
- For iOS: Xcode and CocoaPods
- For Android: Android Studio and Android SDK

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd EduConnect
```

2. Install dependencies:
```bash
yarn install
# or
npm install
```

3. Set up Firebase:
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Enable Firebase Storage
   - Copy your Firebase configuration
   - Create a `.env` file in the root directory (copy from `.env.example`):
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
   EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
   ```
   - See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for detailed Firebase setup instructions

4. Start the development server:
```bash
yarn start
# or
npm start
```

5. Run on your platform:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Press `w` for web browser
- Scan QR code with Expo Go app on your device

## Firebase Configuration

The app uses Firebase as the backend. See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for complete setup instructions.

### Required Firebase Services:
1. **Authentication** - Email/Password authentication
2. **Firestore** - NoSQL database for all app data
3. **Storage** - File storage for assignments and materials

### Firestore Collections Structure:

```
users/               # User accounts
  {userId}
profiles/            # User profiles
  {userId}
courses/             # Courses
  {courseId}/
    subjects/        # Subjects
      {subjectId}/
        materials/   # Study materials
        assignments/ # Assignments
          {assignmentId}/
            submissions/ # Student submissions
notifications/       # Notifications
liveClasses/         # Live classes
feedback/            # User feedback
```

### Previous REST API Endpoints (Now using Firebase):

All data operations now use Firebase:
- **Authentication**: Firebase Auth handles login, register, password reset
- **Database**: Firestore stores all data (users, courses, assignments, etc.)
- **Storage**: Firebase Storage handles file uploads (assignments, materials)
- **Real-time**: Firestore provides real-time updates (can be enabled in future)

The API service layer (`services/api.ts`) abstracts all Firebase operations, so the rest of the app doesn't need to know about Firebase directly.

## Building for Production

### iOS
```bash
eas build --platform ios
```

### Android
```bash
eas build --platform android
```

### Web
```bash
expo export:web
```

## Key Features Implementation

### Authentication Flow
- Firebase Authentication handles all auth operations
- Automatic session persistence via Firebase
- Real-time auth state changes
- Protected routes with role-based access
- Secure token management handled by Firebase

### File Handling
- Document picker for assignment submissions
- Firebase Storage for cloud file storage
- Automatic file URL generation
- PDF and media file support
- Secure file access via Firebase Storage rules

### State Management
- React Context for authentication state
- Local state for component data
- Async storage for caching

### Notifications
- Push notification support via Expo Notifications
- In-app notification center
- Real-time updates (requires backend WebSocket/SSE)

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, email support@educonnect.example.com or open an issue in the repository.
