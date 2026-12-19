/* =====================================================================
   THE IMPOSTER — Supabase Client & Google OAuth Integration
   ===================================================================== */

(function () {
  'use strict';

  const SUPABASE_URL = 'https://loovuouzrdtmwambqrzq.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_U8i6ckB7-uNTs3LySzBilw_TcVKSJT5';
  const PENDING_OAUTH_KEY = 'the_imposter_pending_oauth';

  if (window.supabase && typeof window.supabase.createClient === 'function') {
    window.supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );
    console.log('Supabase connected successfully!');
  } else {
    console.warn('Supabase SDK not loaded; running in offline/local mode.');
    window.supabaseClient = null;
  }

  window.signInWithGoogle = async function (pendingPrefs) {
    if (!window.supabaseClient) {
      return { error: { message: 'Supabase SDK unavailable. Check your internet connection.' } };
    }
    try {
      if (pendingPrefs) {
        localStorage.setItem(PENDING_OAUTH_KEY, JSON.stringify(pendingPrefs));
      }
    } catch (_) {}

    const redirectUrl = window.location.origin + window.location.pathname;
    const { data, error } = await window.supabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl
      }
    });

    if (error) {
      console.error('Google login failed:', error.message);
    }
    return { data, error };
  };

  window.signOutSupabase = async function () {
    if (!window.supabaseClient) return;
    try {
      await window.supabaseClient.auth.signOut();
    } catch (err) {
      console.warn('Supabase signOut error:', err);
    }
  };

  window.consumePendingOAuthPrefs = function () {
    try {
      const raw = localStorage.getItem(PENDING_OAUTH_KEY);
      if (raw) {
        localStorage.removeItem(PENDING_OAUTH_KEY);
        return JSON.parse(raw);
      }
    } catch (_) {}
    return null;
  };

  window.syncSupabaseSession = async function (onSignedIn) {
    if (!window.supabaseClient) return null;
    try {
      const { data } = await window.supabaseClient.auth.getSession();
      if (data && data.session && data.session.user) {
        onSignedIn(data.session.user);
      }
      window.supabaseClient.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session && session.user) {
          onSignedIn(session.user);
        }
      });
      return data ? data.session : null;
    } catch (err) {
      console.warn('Could not read Supabase session:', err);
      return null;
    }
  };
})();
