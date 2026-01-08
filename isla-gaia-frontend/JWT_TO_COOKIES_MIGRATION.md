# JWT to HTTP-Only Cookies Migration Guide

## Overview
This guide documents the migration from storing JWT tokens in localStorage to using HTTP-only cookies. This allows the app to work for users with browser cache disabled.

## What Changed

### Backend (routes/auth.js)
✅ **Completed**
- Login endpoint now sets JWT tokens as HTTP-only cookies
- Refresh endpoint now reads from cookies and sets new cookie
- Logout endpoint now clears authentication cookies
- Authentication middleware reads from cookies first, then falls back to Authorization header (backward compatible)

### Frontend

#### Phase 1: Core Updates (✅ COMPLETED)
1. **Created Safe Storage Utility** (`src/utils/storage.ts`)
   - Handles theme and language preferences with fallbacks
   - Used by App.tsx and LanguageContext

2. **Created API Fetch Wrapper** (`src/utils/api.ts`)
   - Automatically includes `credentials: 'include'` in all requests
   - Handles JSON serialization
   - Simplifies API calls across the app

3. **Updated Core Files** (✅ COMPLETED)
   - `src/App.tsx` - Removed all localStorage token usage
   - `src/contexts/FavoritesContext.tsx` - Updated to use apiFetch wrapper
   - `src/contexts/LanguageContext.tsx` - Uses safe storage for language

#### Phase 2: Remaining Component Updates (IN PROGRESS)
Need to update 16 component files to use the new apiFetch wrapper. Pattern is simple:

**Before:**
```typescript
const token = localStorage.getItem('authToken');
const response = await fetch(url, {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(data)
});
```

**After:**
```typescript
import { apiPost, apiGet, apiDelete, apiPut } from '../utils/api';

const response = await apiPost(url, data);
// Credentials and headers are automatically handled
```

### Files to Update (16 remaining)

These files contain `localStorage.getItem('authToken')` and need to be migrated:

#### Admin Components (8 files)
- [ ] `src/components/admin/AdminPanel.tsx`
- [ ] `src/components/admin/AddBookModal.tsx`
- [ ] `src/components/admin/EditBookModal.tsx`
- [ ] `src/components/admin/AddUserModal.tsx`
- [ ] `src/components/admin/EditUserModal.tsx`
- [ ] `src/components/admin/AddLoanModal.tsx`
- [ ] `src/components/admin/RenewalRequestModal.tsx`
- [ ] `src/components/admin/OverdueLoansView.tsx`
- [ ] `src/components/admin/GlobalSettingsTab.tsx`
- [ ] `src/components/admin/ReservationQueueModal.tsx`
- [ ] `src/components/admin/AdminRequirementsView.tsx`

#### Page Components (3 files)
- [ ] `src/pages/LivroPage.tsx`
- [ ] `src/pages/PerfilPage.tsx`

#### Other Components (4 files)
- [ ] `src/components/LoanHistoryModal.tsx`
- [ ] `src/components/AccountSettingsModal.tsx`
- [ ] `src/components/ProfessorRequirements.tsx`

## Migration Pattern

### Step 1: Import API Functions
```typescript
// Add this import at the top of the file
import { apiFetch, apiGet, apiPost, apiPut, apiDelete } from '../utils/api';
```

### Step 2: Remove Token Handling
Delete lines like:
```typescript
const token = localStorage.getItem('authToken');
if (!token) {
  // error handling
}
```

### Step 3: Replace Fetch Calls

#### GET Request
```typescript
// Before
const response = await fetch(url, {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

// After
const response = await apiGet(url);
```

#### POST Request
```typescript
// Before
const response = await fetch(url, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(data)
});

// After
const response = await apiPost(url, data);
```

#### PUT Request
```typescript
// Before
const response = await fetch(url, {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(data)
});

// After
const response = await apiPut(url, data);
```

#### DELETE Request
```typescript
// Before
const response = await fetch(url, {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

// After
const response = await apiDelete(url);
```

#### Custom Headers (if needed)
```typescript
// If you need to add custom headers
const response = await apiFetch(url, {
  method: 'POST',
  body: JSON.stringify(data),
  headers: {
    'X-Custom-Header': 'value'
  }
});
```

## Testing

### Manual Testing Steps
1. Disable browser cache in DevTools (F12 > Storage > Disable all)
2. Log in with test account
3. Verify you can:
   - Browse the catalog
   - Add/remove favorites
   - Access user profile
   - Access admin panel
   - Make API calls that require authentication
4. Refresh the page - user should still be logged in
5. Log out and verify logout works

### Browser DevTools Verification
1. Open DevTools (F12)
2. Go to Application > Cookies
3. Should see `authToken` and `refreshToken` cookies
4. These should be marked as `HttpOnly` (not visible to JavaScript)

## Backend Environment Variables

Make sure these are set in your `.env` file:

```env
# Optional: customize token expiration in milliseconds
JWT_EXPIRES_IN_MS=900000        # 15 minutes
JWT_REFRESH_EXPIRES_IN_MS=604800000  # 7 days

# These should already exist
JWT_SECRET=your_secret_key
JWT_REFRESH_SECRET=your_refresh_secret
NODE_ENV=production  # Set to production for secure cookies
```

## Security Improvements

✅ **Before (localStorage):**
- Tokens stored in JavaScript-accessible storage
- Vulnerable to XSS attacks
- Can be seen in DevTools

✅ **After (HTTP-only Cookies):**
- Tokens in HTTP-only cookies (not accessible to JavaScript)
- Protected against XSS attacks
- Browsers automatically handle cookie transmission
- Simpler client-side code

## Backward Compatibility

The backend still supports the old Authorization header format for:
- Testing with curl/Postman
- Mobile apps
- Legacy integrations

So breaking changes are NOT expected. The migration is purely a frontend improvement.

## Common Issues & Solutions

### Issue: Login works but profile page shows "not authenticated"
**Solution:** Ensure CORS has `credentials: true` (already configured in app.js)

### Issue: Cookies not being set
**Solution:**
- Check NODE_ENV=production in backend
- Verify cookie settings in auth.js
- Check that apiFetch is being used (includes credentials: 'include')

### Issue: "Refresh token invalid" error
**Solution:**
- Verify `/api/auth/refresh` endpoint is being called with credentials
- Check refreshAccessToken() in App.tsx is using `credentials: 'include'`

## Timeline

- ✅ Phase 1: Backend changes
- ✅ Phase 1: Storage utilities created
- ✅ Phase 1: API wrapper created
- ✅ Phase 1: Core files updated (App.tsx, Contexts)
- 🔄 Phase 2: Component updates (in progress)
- ⏳ Phase 3: Testing with cache disabled
- ⏳ Phase 4: Deployment

## Questions?

Check these files for examples:
- `src/contexts/FavoritesContext.tsx` - Shows how to use apiFetch
- `src/utils/api.ts` - API wrapper with full documentation
- `isla-gaia-backend/routes/auth.js` - Backend implementation
