# Firestore Indexes Setup Guide

Firestore requires composite indexes for queries that combine `where` clauses with `orderBy` on different fields. This guide shows you how to create the necessary indexes for EduConnect.

## Method 1: Automatic Index Creation (Easiest)

When you run the app and it tries to execute a query that needs an index, Firebase will automatically:

1. Show an error message with a direct link
2. Click the link in the error message
3. It will take you directly to the Firebase Console with the index pre-configured
4. Click "Create Index"

This is the **easiest method** - just use your app and create indexes as needed!

## Method 2: Manual Index Creation via Firebase Console

### Step 1: Navigate to Firestore Indexes

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Firestore Database** > **Indexes** tab
4. Click **"Create Index"** button

### Step 2: Create Required Indexes

#### Index 1: Notifications by User and Created Date

**Collection ID:** `notifications`

**Fields to index:**
1. Field: `userId`
   - Order: **Ascending**
2. Field: `createdAt`
   - Order: **Descending**

**Query scope:** Collection
- Collection group: No

Click **"Create"**

---

#### Index 2: Live Classes by Scheduled Date (Upcoming)

**Collection ID:** `liveClasses`

**Fields to index:**
1. Field: `scheduledAt`
   - Order: **Ascending**

**Query scope:** Collection
- Collection group: No

Click **"Create"**

**Note:** This index is for queries that only use `orderBy('scheduledAt')` without a where clause.

---

#### Index 3: Live Classes by Course and Scheduled Date

**Collection ID:** `liveClasses`

**Fields to index:**
1. Field: `courseId`
   - Order: **Ascending**
2. Field: `scheduledAt`
   - Order: **Ascending**

**Query scope:** Collection
- Collection group: No

Click **"Create"**

---

#### Index 4: Live Classes for Upcoming (with range query)

**Collection ID:** `liveClasses`

**Fields to index:**
1. Field: `scheduledAt`
   - Order: **Ascending**
   - Query scope: **Ascending** (for >= queries)

**Query scope:** Collection
- Collection group: No

Click **"Create"**

**Note:** This handles queries like `where('scheduledAt', '>=', now)` with `orderBy('scheduledAt')`.

---

#### Index 5: Notification History (Admin)

**Collection ID:** `notifications`

**Fields to index:**
1. Field: `createdAt`
   - Order: **Descending**

**Query scope:** Collection
- Collection group: No

Click **"Create"**

---

## Method 3: Using firestore.indexes.json (Recommended for Teams)

You can define all indexes in a configuration file that can be version controlled.

### Step 1: Create firestore.indexes.json

Create a file `firestore.indexes.json` in your project root:

```json
{
  "indexes": [
    {
      "collectionGroup": "notifications",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "userId",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "createdAt",
          "order": "DESCENDING"
        }
      ]
    },
    {
      "collectionGroup": "liveClasses",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "scheduledAt",
          "order": "ASCENDING"
        }
      ]
    },
    {
      "collectionGroup": "liveClasses",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "courseId",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "scheduledAt",
          "order": "ASCENDING"
        }
      ]
    },
    {
      "collectionGroup": "notifications",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "createdAt",
          "order": "DESCENDING"
        }
      ]
    }
  ],
  "fieldOverrides": []
}
```

### Step 2: Deploy Indexes via Firebase CLI

1. Install Firebase CLI (if not already installed):
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize Firestore in your project (if not already):
   ```bash
   firebase init firestore
   ```

4. Deploy indexes:
   ```bash
   firebase deploy --only firestore:indexes
   ```

This will create all indexes defined in the `firestore.indexes.json` file.

## Index Status and Monitoring

### Check Index Status

1. Go to **Firestore Database** > **Indexes** tab
2. You'll see all your indexes with their status:
   - **Building** - Index is being created (can take a few minutes)
   - **Enabled** - Index is ready to use
   - **Error** - There was a problem creating the index

### Wait for Indexes to Build

- Index creation can take **1-5 minutes** depending on the amount of data
- While building, queries that require the index will fail with an error
- Once the status changes to **"Enabled"**, you can use the queries

## Common Queries That Need Indexes

Based on the EduConnect API, here are the queries that require indexes:

### 1. Get User Notifications
```javascript
query(
  collection(firestore, 'notifications'),
  where('userId', '==', user.uid),
  orderBy('createdAt', 'desc')
)
```
**Required Index:** `notifications` - userId (ASC), createdAt (DESC)

### 2. Get Upcoming Live Classes
```javascript
query(
  collection(firestore, 'liveClasses'),
  where('scheduledAt', '>=', now),
  orderBy('scheduledAt', 'asc'),
  limit(10)
)
```
**Required Index:** `liveClasses` - scheduledAt (ASC)

### 3. Get Live Classes by Course
```javascript
query(
  collection(firestore, 'liveClasses'),
  where('courseId', '==', courseId),
  orderBy('scheduledAt', 'asc')
)
```
**Required Index:** `liveClasses` - courseId (ASC), scheduledAt (ASC)

### 4. Get Notification History (Admin)
```javascript
query(
  collection(firestore, 'notifications'),
  orderBy('createdAt', 'desc'),
  limit(100)
)
```
**Required Index:** `notifications` - createdAt (DESC)

## Troubleshooting

### Error: "The query requires an index"

**Solution:**
1. Click the error link in your console/logs
2. Or manually create the index following Method 2 above
3. Wait for the index to build (check status in Firebase Console)

### Error: "Index is still building"

**Solution:**
- Wait a few minutes
- Check the index status in Firebase Console
- Queries will work automatically once the index is enabled

### Multiple Indexes Needed

If you have multiple queries with different field combinations, you may need multiple indexes. Each combination of `where` + `orderBy` fields typically needs its own index.

## Best Practices

1. **Let Firebase guide you** - Use the automatic link method (Method 1) for the easiest setup
2. **Version control** - Use `firestore.indexes.json` for teams and CI/CD
3. **Monitor index usage** - Check Firebase Console to see which indexes are used most
4. **Remove unused indexes** - Clean up indexes that are no longer needed (they still count towards quota)

## Quick Reference

| Query Type | Collection | Index Fields |
|------------|-----------|--------------|
| User notifications | `notifications` | userId (ASC), createdAt (DESC) |
| All live classes | `liveClasses` | scheduledAt (ASC) |
| Live classes by course | `liveClasses` | courseId (ASC), scheduledAt (ASC) |
| Notification history | `notifications` | createdAt (DESC) |

## Need Help?

If you encounter issues:
1. Check the error message in your app/console - it usually contains a direct link
2. Verify the field names match exactly (case-sensitive)
3. Make sure the query scope is correct (Collection vs Collection Group)
4. Check Firebase Console for index build errors

