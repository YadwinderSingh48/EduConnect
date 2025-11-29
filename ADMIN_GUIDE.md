# Admin Guide - EduConnect

This guide explains how to set up an admin account and use the admin panel to manage content.

## Creating an Admin User

### Method 1: Through Firebase Console (Recommended)

1. **Register a user normally** through the app (they will be a student by default)
2. Go to [Firebase Console](https://console.firebase.google.com/)
3. Select your project
4. Go to **Firestore Database**
5. Find the `users` collection
6. Locate the user document you want to make admin
7. Click on the document to edit it
8. Find the `role` field and change it from `"student"` to `"admin"`
9. Save the document

### Method 2: During Registration (Code Modification)

You can modify the registration code to allow admin registration, but this is **not recommended** for production. For production, always use Method 1.

## Admin Login

1. Open the EduConnect app
2. Use the email and password of the admin user
3. After login, you'll be automatically redirected to the **Admin Panel**

## Admin Panel Features

### Dashboard (`/(admin)/index`)
- Overview of all statistics
- Quick access to all management features
- Recent users and courses

### User Management (`/(admin)/users`)
- View all registered users
- Search users by name, email, or role
- Enable/disable user accounts
- Reset user passwords

### Course Management (`/(admin)/courses`)
- View all courses
- **Create new courses** - Click "+ Add Course"
- View course details
- Delete courses
- **Upload study materials** - Click "Upload Material" on any course

### Assignment Management (`/(admin)/assignments`)
- View all assignments
- **Create new assignments** - Click "+ Add Assignment"
- View assignment submissions
- Delete assignments

### Notification Management (`/(admin)/notifications`)
- View notification history
- **Send notifications** - Click "+ Send Notification"
- Notifications can be sent to all users

## Creating Content

### 1. Creating a Course

1. Go to **Admin Panel** > **Courses** tab
2. Click **"+ Add Course"** button
3. Fill in the form:
   - **Course Name** (required)
   - **Description** (required)
   - **Instructor Name** (required)
4. Click **"Create Course"**
5. The course will be created and appear in the courses list

### 2. Adding Subjects to a Course

Subjects are created when you upload materials or create assignments. You can also add them programmatically through the API.

### 3. Uploading Study Materials

1. Go to **Admin Panel** > **Courses** tab
2. Find the course you want to add materials to
3. Click **"Upload Material"** button
4. Fill in the form:
   - **Material Title** (required)
   - **Description** (optional)
   - **Course** (select from list)
   - **Subject** (select from list - appears after selecting course)
   - **Material Type** (PDF, Video, Document, or Link)
   - **File** (select file from device)
5. Click **"Upload Material"**
6. The material will be uploaded to Firebase Storage and linked to the subject

### 4. Creating an Assignment

1. Go to **Admin Panel** > **Assignments** tab
2. Click **"+ Add Assignment"** button
3. Fill in the form:
   - **Assignment Title** (required)
   - **Description** (required)
   - **Course** (select from list)
   - **Subject** (select from list - appears after selecting course)
   - **Deadline** (required - format: YYYY-MM-DDTHH:mm, e.g., 2024-12-31T23:59)
   - **Max Marks** (required - numeric value)
4. Click **"Create Assignment"**
5. The assignment will be created and visible to students enrolled in that course

### 5. Sending Notifications

1. Go to **Admin Panel** > **Notifications** tab
2. Click **"+ Send Notification"** button
3. Fill in the form:
   - **Title** (required)
   - **Message** (required)
   - **Type** (Info, Alert, Deadline, or Assignment)
4. Click **"Send Notification"**
5. The notification will be sent to all users

## Workflow Example

Here's a typical workflow for setting up a new course:

1. **Create Course**
   - Admin Panel > Courses > "+ Add Course"
   - Enter course details

2. **Create Subject** (if needed)
   - Subjects are typically created when you first upload material or create an assignment for that subject
   - Or create them programmatically

3. **Upload Materials**
   - Admin Panel > Courses > "Upload Material"
   - Select course and subject
   - Upload PDFs, videos, or documents

4. **Create Assignments**
   - Admin Panel > Assignments > "+ Add Assignment"
   - Select course and subject
   - Set deadline and max marks

5. **Send Notifications**
   - Admin Panel > Notifications > "+ Send Notification"
   - Inform students about new content or deadlines

## Managing Users

### Enable/Disable Users
1. Go to **Admin Panel** > **Users** tab
2. Find the user
3. Toggle the **"Active"** switch
4. Disabled users cannot log in

### Reset User Password
1. Go to **Admin Panel** > **Users** tab
2. Find the user
3. Click **"Reset Password"** button
4. A temporary password will be generated
5. Share this password with the user (they should change it after login)

### Search Users
- Use the search bar at the top
- Search by name, email, or role
- Results update in real-time

## Tips

1. **Course Organization**: Create courses first, then add subjects, then upload materials and create assignments
2. **File Sizes**: Keep uploaded files under 10MB for best performance
3. **Deadlines**: Use ISO format (YYYY-MM-DDTHH:mm) for assignment deadlines
4. **Notifications**: Use different notification types to help students filter (Info, Alert, Deadline, Assignment)
5. **User Management**: Regularly review and manage user accounts for security

## Troubleshooting

### Can't see admin panel after login
- Check that the user's `role` field in Firestore is set to `"admin"` (not `"student"`)
- Logout and login again
- Check Firebase Console > Firestore > users collection

### Can't upload files
- Check file size (should be under 10MB)
- Ensure Firebase Storage is enabled
- Check Storage security rules allow admin uploads

### Can't create assignments
- Ensure you've selected both a course and subject
- Check that the deadline format is correct (YYYY-MM-DDTHH:mm)
- Verify max marks is a valid number

### Notifications not appearing
- Check that notifications are being created in Firestore
- Verify the notification query has the correct index (see FIRESTORE_INDEXES.md)

## Security Notes

- **Never share admin credentials**
- **Always use strong passwords**
- **Regularly review user accounts**
- **Monitor admin activity** through Firebase Console logs
- **Keep Firebase security rules updated**

For more information, see:
- [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) - Firebase configuration
- [FIRESTORE_INDEXES.md](./FIRESTORE_INDEXES.md) - Database indexes

