# Challenge Feature Setup

This document explains how to set up and use the new challenge functionality in the Smile Checker app with the Profiles architecture.

## Database Setup

1. **Create Tables in Supabase Dashboard**
   - Go to your Supabase project dashboard
   - Navigate to the "Table Editor" section
   - Create the following tables:

### Profiles Table

Create a new table called `profiles` with these columns:

- `id` (uuid, primary key, default: `gen_random_uuid()`)
- `user_id` (uuid, references `auth.users(id)`, unique, not null)
- `email` (text, not null)
- `created_at` (timestamptz, default: `now()`)

### Challenges Table

Create a new table called `challenges` with these columns:

- `id` (int8, primary key, default: `auto_increment()`)
- `created_at` (timestamptz, default: `now()`)
- `challenger_profile_id` (uuid, references `profiles(id)`, not null)
- `challenged_profile_id` (uuid, references `profiles(id)`, not null)
- `completed` (bool, default: `false`)
- `deadline` (timestamptz, not null)

2. **Enable Row Level Security (RLS)**
   - Enable RLS on both tables
   - Add the following policies:

### Profiles Table Policies

- **Select Policy**: `true` (allow all users to view profiles)
- **Insert Policy**: `auth.uid() = user_id` (users can only insert their own profile)
- **Update Policy**: `auth.uid() = user_id` (users can only update their own profile)

### Challenges Table Policies

- **Select Policy**:
  ```sql
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND (profiles.id = challenger_profile_id OR profiles.id = challenged_profile_id)
  )
  ```
- **Insert Policy**:
  ```sql
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.id = challenger_profile_id
  )
  ```
- **Update Policy**:
  ```sql
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.id = challenged_profile_id
  )
  ```

3. **Create Database Function**
   - Go to "SQL Editor" in Supabase
   - Run this function to auto-create profiles on signup:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

## Architecture Overview

The new architecture uses a three-layer approach:

1. **auth.users** - Supabase Auth users (managed by Supabase)
2. **profiles** - Application user data (intermediate table)
3. **challenges** - Challenge relationships between profiles

This separation allows for:

- Better data organization
- Easier user data management
- Cleaner foreign key relationships
- More flexible user profile extensions

## Features Implemented

### 1. Challenge Data Structure

The challenge data structure with profiles:

```typescript
interface Challenge {
  id: number
  created_at: string
  challenger_profile_id: string
  challenged_profile_id: string
  completed: boolean
  deadline: string
  profiles?: {
    user_id: string
    email: string
  }[]
}

interface Profile {
  id: string
  user_id: string
  email: string
  created_at: string
}
```

### 2. Query Challenges

The component automatically queries challenges where the current user is either:

- The challenger (via `challenger_profile_id`)
- The challenged user (via `challenged_profile_id`)

### 3. Email Input Form

- Simple email input field to create challenges
- Validates that the profile exists before creating the challenge
- Shows a list of available profiles for easy selection
- Sets a 24-hour deadline automatically

### 4. Challenge Management

- View all your challenges (as challenger or challenged)
- Accept challenges (if you're the challenged user)
- See challenge status (Active, Completed, Expired)
- Visual indicators for different challenge states

## Usage

### Creating a Challenge

1. Navigate to the Challenge page
2. Click "Create Challenge"
3. Enter the email address of the user you want to challenge
4. Click "Create Challenge"
5. The challenge will be created with a 24-hour deadline

### Viewing Challenges

1. The "My Challenges" view shows all challenges involving you
2. Challenges are color-coded:
   - Blue: Active challenges
   - Green: Completed challenges
   - Red: Expired challenges

### Accepting Challenges

1. If you're the challenged user, you'll see an "Accept Challenge" button
2. Click it to mark the challenge as completed
3. Only active, non-expired challenges can be accepted

## Security Features

- Row Level Security (RLS) policies ensure users can only:
  - View challenges they're involved in (via profile relationships)
  - Create challenges as the challenger
  - Accept challenges as the challenged user
- Users cannot challenge themselves
- Automatic profile record creation on signup
- Profile-based access control

## Database Queries Used

### Fetch User's Challenges

```sql
SELECT * FROM challenges
JOIN profiles ON (profiles.id = challenger_profile_id OR profiles.id = challenged_profile_id)
WHERE profiles.user_id = 'user_id'
ORDER BY created_at DESC
```

### Create Challenge

```sql
INSERT INTO challenges (challenger_profile_id, challenged_profile_id, deadline)
VALUES ('challenger_profile_id', 'challenged_profile_id', 'deadline_timestamp')
```

### Accept Challenge

```sql
UPDATE challenges
SET completed = true
WHERE id = 'challenge_id' AND challenged_profile_id = 'current_profile_id'
```

## Error Handling

The component includes error handling for:

- Profile not found when creating challenges
- Database connection issues
- Invalid challenge operations
- Network errors
- Missing profile records

All errors are logged to the console and displayed to the user via alerts.
