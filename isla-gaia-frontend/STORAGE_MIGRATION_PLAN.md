# Storage Migration Plan

## Overview
Users with disabled browser cache/localStorage cannot use the app properly. This plan migrates critical data to server-side sessions while keeping non-critical preferences client-side with safe fallbacks.

## Current Usage Summary
Total localStorage instances: **60+**
- **Critical (Auth)**: authToken, refreshToken, userData
- **Non-critical (Preferences)**: theme, language

---

## Migration Strategy

### Phase 1: CRITICAL - Server-Side Sessions (Auth)
**Priority: HIGH** - These affect core functionality

#### Current Setup (Problematic)
```
Client (localStorage) ←→ App State ←→ Backend
```

#### Desired Setup
```
Browser Cookies (HttpOnly) ←→ Backend Sessions ←→ App State
```

**What to migrate:**
1. **authToken** → HTTP-only Cookie (Session)
2. **refreshToken** → HTTP-only Cookie (Session)
3. **userData** → Backend session or re-fetch on app load

**Affected Files:**
- `src/App.tsx:24,81,96-101,124,130-138,147-149,156,210,213`
- `src/components/Layout.tsx:108-109`
- `src/contexts/FavoritesContext.tsx:37,78,82,135,139`
- `src/components/**/*.tsx` - Auth token retrieval in 20+ files

**Backend Changes Needed:**
- Implement session middleware (express-session or similar)
- Set authentication cookies with HttpOnly flag
- Add session persistence to database
- Create `/api/auth/me` endpoint to check session status

---

### Phase 2: NON-CRITICAL - Safe Client-Side Storage (Preferences)
**Priority: MEDIUM** - UX improvement, not core functionality

#### Strategy
- Use new `storage.ts` utility with fallback chain:
  - Try localStorage
  - Fall back to sessionStorage (lost on refresh)
  - Fall back to in-memory (lost on refresh)
  - Warn user if limited storage available

**What to migrate:**
1. **theme** → Safe client-side storage (graceful degradation)
2. **language** → Safe client-side storage (graceful degradation)

**Affected Files:**
- `src/App.tsx:24,210,213`
- `src/contexts/LanguageContext.tsx:33,42`

---

## Implementation Steps

### ✅ Step 0: Create Safe Storage Utility
**Status: DONE**
- Created `src/utils/storage.ts`
- Provides safe wrapper around localStorage with fallbacks
- Includes helpers for JSON serialization

### Step 1: Update Non-Critical Storage (Easy Win)
**Est. Effort: 30 minutes**

Replace all instances of:
```typescript
localStorage.getItem('theme')  → getStorageItem('theme')
localStorage.setItem('theme', value)  → setStorageItem('theme', value)
localStorage.getItem('language')  → getStorageItem('language')
localStorage.setItem('language', value)  → setStorageItem('language', value)
```

**Files to update:**
1. `src/App.tsx` - theme handling
2. `src/contexts/LanguageContext.tsx` - language preference

**No backend changes needed**

### Step 2: Implement Backend Session Management
**Est. Effort: 2-3 hours**

Backend changes (Node.js/Express):
```javascript
// 1. Install express-session
npm install express-session connect-mongo

// 2. Add middleware
app.use(session({
  secret: process.env.SESSION_SECRET,
  store: new MongoStore({ mongoUrl: process.env.MONGO_URI }),
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  }
}));

// 3. Modify login endpoint to set session
app.post('/api/login', (req, res) => {
  // Authenticate user
  req.session.userId = user._id;
  req.session.userData = user;
  res.json({ success: true });
});

// 4. Add session check endpoint
app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ userId: req.session.userId, userData: req.session.userData });
});

// 5. Modify logout
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});
```

**Files to update:**
- Authentication routes (likely in `routes/auth.js` or similar)
- Login handler
- Logout handler
- Any token validation middleware

### Step 3: Update Frontend to Use Backend Sessions
**Est. Effort: 1-2 hours**

Remove all direct localStorage token access and replace with:
```typescript
// Instead of: const token = localStorage.getItem('authToken')
// Use: Session is automatically sent via HTTP-only cookies
// No need to manually include token in headers for same-origin requests
```

For CORS requests, configure:
```typescript
fetch(url, {
  credentials: 'include', // Send cookies with cross-origin requests
  // ...
})
```

**Files to update:**
- `src/App.tsx` - Authentication initialization
- `src/contexts/FavoritesContext.tsx` - API calls
- All components making API calls (20+ files)
- `src/services/api.ts` or fetch wrappers - if exists

### Step 4: Add Storage Mode Indicator (Optional)
**Est. Effort: 15 minutes**

Add warning banner if storage is limited:
```typescript
import { getStorageMode, hasLimitedStorage } from '../utils/storage';

export const StorageBanner = () => {
  if (hasLimitedStorage()) {
    return (
      <div className="bg-yellow-100 p-3 text-sm">
        ⚠️ Your browser cache is disabled. Preferences won't be saved.
      </div>
    );
  }
  return null;
};
```

---

## Testing Plan

### Unit Tests
- Test `storage.ts` with all fallback scenarios
- Mock disabled localStorage/sessionStorage

### Integration Tests
- Test login/logout with session cookies
- Verify session persists across page refresh
- Test with cache disabled in browser DevTools

### Manual Testing
1. Disable browser cache in DevTools
2. Log in and verify session persists
3. Refresh page and verify still logged in
4. Change theme/language and verify preferences work (or warning shown)
5. Test with private browsing window

---

## Rollout Plan

1. **Week 1**: Implement Phase 2 (safe storage utility) - Low risk
2. **Week 2**: Implement Phase 1 backend (session middleware) - Coordinate with team
3. **Week 3**: Update frontend to use sessions - Test thoroughly
4. **Week 4**: Test with cache disabled, deploy

---

## Fallback Strategy

If backend sessions cannot be fully migrated immediately:

**Hybrid Approach:**
- Keep localStorage for tokens (not ideal, but works)
- Use safe storage utility wrapper
- Users with cache disabled get limited functionality with warning
- Gradually migrate to sessions in background

```typescript
// Can use safe storage immediately without backend changes
import { getStorageItem, setStorageItem } from '../utils/storage';

const token = getStorageItem('authToken');
```

---

## Benefits After Migration

✅ App works for 100% of users (even with cache disabled)
✅ More secure (HttpOnly cookies, no token in JS)
✅ Simpler frontend (no token management)
✅ Server can manage session lifetime
✅ Cross-tab session synchronization
✅ CSRF protection easier to implement
✅ Compliant with security best practices

---

## Files Reference

**New:**
- `src/utils/storage.ts` - Safe storage utility

**To Update (Phase 2):**
- `src/App.tsx` - Theme storage
- `src/contexts/LanguageContext.tsx` - Language storage

**To Update (Phase 1 - Backend):**
- `routes/auth.js` or authentication routes
- Middleware files
- Login/logout handlers

**To Update (Phase 1 - Frontend):**
- `src/App.tsx` - Auth initialization
- `src/contexts/FavoritesContext.tsx`
- All files with `localStorage.getItem('authToken')`
- API service files
